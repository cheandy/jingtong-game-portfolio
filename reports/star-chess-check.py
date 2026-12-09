"""Play through opening deployment and a real encounter in the browser edition."""

import asyncio
import re
from argparse import ArgumentParser
from pathlib import Path
from urllib.parse import urljoin

from playwright.async_api import async_playwright


async def play(base, channel, screenshots):
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(channel=channel)
        page = await browser.new_page(viewport={"width": 1500, "height": 1040})
        page.set_default_timeout(10000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda response: errors.append(f"{response.status} {response.url}")
                if response.status >= 400 else None)
        await page.add_init_script("""() => {
          let seed = 71249;
          Math.random = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
          };
        }""")
        response = await page.goto(urljoin(base, "play/star-chess/"))
        assert response and response.ok
        assert await page.get_by_role("heading", name="素材与技术来源").count() == 1
        game = page.frame_locator("iframe")
        await game.get_by_role("button", name="开始新局").click()
        for index, cell in enumerate(("B2", "D2", "F2", "H2")):
            squad = game.locator(".opening-squad-select").first
            for _ in range(4 if index == 0 else 1):
                await game.locator(".pool-grid .opening-member").first.click()
                await squad.click()
            if await squad.get_attribute("aria-pressed") != "true":
                await squad.click()
            await game.locator(f'.cell-hit[data-cell="{cell}"]').click()
        dialog = game.get_by_role("dialog")
        await dialog.get_by_role("button").first.click()
        await dialog.get_by_role("button", name="确认选择").click()
        await game.get_by_text("我方行动", exact=True).first.wait_for()
        if screenshots:
            await game.locator(".board").screenshot(path=screenshots / "chess-board.png")
        ally_turn = game.get_by_text("我方行动", exact=True).first
        encounter = dialog.get_by_role("heading", name="战斗遭遇")
        for turn in range(9):
            await ally_turn.or_(encounter).first.wait_for()
            if await encounter.count():
                break
            allied = game.locator(".cell:has(.piece-token.ally:not(.locked)) > .cell-hit")
            if not await allied.count():
                await game.get_by_role("button", name="结束行动", exact=True).click()
                continue
            unit = allied.first
            await unit.click()
            if screenshots:
                await game.locator(".board").screenshot(path=screenshots / "chess-turn.png")
            target = game.locator(".cell.target > .cell-hit")
            if await target.count():
                await target.first.click()
                break
            legal = game.locator('.cell.legal > .cell-hit:not([aria-label*="格"])')
            moves = await legal.evaluate_all("cells => cells.map(cell => cell.dataset.cell)")
            if moves:
                cell = max(moves, key=lambda square: int(square[1]))
                await game.locator(f'.cell.legal > .cell-hit[data-cell="{cell}"]').click()
            if await encounter.count():
                break
            end_turn = game.get_by_role("button", name="结束行动", exact=True)
            if not await end_turn.is_enabled():
                raise AssertionError(f"Turn {turn+1}: {(await game.locator('body').inner_text())[-980:]}")
            await end_turn.click()
            if await dialog.get_by_role("button", name="确认结束").count():
                await dialog.get_by_role("button", name="确认结束").click()
        await dialog.get_by_role("heading", name="战斗遭遇").wait_for()
        async with page.expect_response(lambda response: response.url.endswith("/battle-engine.zip"), timeout=30000) as packet:
            await dialog.get_by_role("button", name=re.compile("确认交战|迎战")).click()
        assert (await packet.value).ok
        await dialog.get_by_role("heading", name="战斗结算").wait_for(timeout=90000)
        assert await dialog.get_by_text("已清除", exact=False).count() > 0
        if screenshots:
            await dialog.screenshot(path=screenshots / "chess-report.png")
        assert not errors, errors
        print(f"{channel}: 4 squads deployed, real battle resolved and shown in the report", flush=True)
        await browser.close()


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("base", nargs="?", default="http://127.0.0.1:4173/")
    cli.add_argument("--channel", default="chrome", choices=["chrome", "msedge"])
    cli.add_argument("--screenshots", type=Path)
    args = cli.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    asyncio.run(play(args.base.rstrip("/") + "/", args.channel, args.screenshots))
