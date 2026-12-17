"""Run with Python Playwright against the built site and capture QA screenshots."""

from argparse import ArgumentParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from playwright.async_api import async_playwright
import asyncio


def monitor(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda response: errors.append(f"{response.status} {response.url}")
            if response.status >= 400 else None)
    return errors


async def get(page, base, path=""):
    response = await page.goto(urljoin(base, path), wait_until="load")
    assert response and response.ok, path
    assert await page.locator("h1").count() == 1, path


async def ensure_layout(page):
    widths = await page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    assert widths[0] <= widths[1] + 1, widths
    broken = await page.locator("main img").evaluate_all("""
        async images => {
          images.forEach(img => { img.loading = "eager"; });
          await Promise.all(images.map(img => img.decode().catch(() => {})));
          return images.filter(img => !img.naturalWidth).map(img => img.src);
        }""")
    assert broken == [], broken


async def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("base", nargs="?", default="http://127.0.0.1:4173/")
    cli.add_argument("--channel", action="append", choices=["chrome", "msedge", "chromium"])
    cli.add_argument("--screenshots", type=Path)
    args = cli.parse_args()
    base = args.base.rstrip("/") + "/"
    slugs = ["star-chess", "foundry", "industry-research", "donor-management"]
    routes = ["", "projects/", "play/", "design/", "about/", "play/foundry/", "play/star-chess/"]
    routes += [f"{kind}/{slug}/" for kind in ("projects", "design") for slug in slugs]
    async with async_playwright() as playwright:
        for channel in args.channel or ["chrome", "msedge"]:
            browser = await playwright.chromium.launch(channel=None if channel == "chromium" else channel)
            print(f"{channel} {browser.version}", flush=True)
            context = await browser.new_context(viewport={"width": 1440, "height": 1000})
            page = await context.new_page()
            issues = monitor(page)
            checked = set()
            for route in routes:
                await get(page, base, route)
                await ensure_layout(page)
                links = await page.locator("a[href]").evaluate_all("links => links.map(a => a.href)")
                for url in links:
                    parsed = urlsplit(url)
                    if parsed.netloc != urlsplit(base).netloc or url in checked:
                        continue
                    response = await context.request.get(url.split("#", 1)[0])
                    assert response.ok, f"{response.status} {url}"
                    checked.add(url)
                if route in ("", "projects/foundry/", "play/foundry/", "design/", "design/foundry/") and args.screenshots:
                    args.screenshots.mkdir(parents=True, exist_ok=True)
                    name = route.strip("/").replace("/", "-") or "home"
                    await page.screenshot(path=args.screenshots / f"{channel}-{name}.png", animations="disabled")
            await get(page, base, "projects/")
            titles = await page.locator("[data-catalog] .project-card h3").all_text_contents()
            assert titles == ["游戏造物局", "将军！星际棋战", "AI 驱动精品小游戏趋势调研", "知更鸟｜捐赠人维护系统"], titles
            assert await page.locator("[data-catalog] .project-card:visible").count() == len(slugs)
            assert await page.locator("[data-catalog] a[href*='/play/']").count() == 0
            await page.get_by_role("button", name="玩法提案", exact=True).click()
            assert await page.locator("[data-catalog] .project-card:visible h3").all_text_contents() == ["将军！星际棋战"]
            await page.reload()
            assert await page.locator("[data-catalog] .project-card:visible h3").all_text_contents() == ["将军！星际棋战"]
            await page.get_by_role("button", name="团队项目", exact=True).click()
            assert await page.locator("[data-catalog] .project-card:visible").count() == 1
            await page.go_back()
            assert await page.locator("[data-catalog] .project-card:visible h3").all_text_contents() == ["将军！星际棋战"]
            await page.get_by_role("button", name="后台系统", exact=True).click()
            backend = page.locator("[data-catalog] .project-card:visible")
            assert await backend.count() == 1
            await backend.get_by_role("link", name="项目详情").click()
            assert await page.get_by_role("heading", name="知更鸟｜捐赠人维护系统", exact=True).is_visible()
            assert await page.locator(".detail-status .status").inner_text() == "已结项"
            assert await page.locator(".awards dt").all_text_contents() == ["团队", "个人"]
            assert await page.locator(".awards dd").all_text_contents() == ["最佳方案奖", "最善协同奖"]
            assert await page.locator(".flow-nodes li").count() == 4
            await page.get_by_role("link", name="查看六张业务表的分工").click()
            assert await page.locator("#design-rules .design-rules > div").count() == 6
            await get(page, base, "about/#ai")
            assert await page.locator("#ai strong span").all_text_contents() == [
                "ChatGPT", "DeepSeek", "Grok", "Codex", "Cursor"
            ]
            assert await page.locator("#ai .subscriptions span").all_text_contents() == [
                "ChatGPT Plus × 2", "Cursor Plus × 1"
            ]
            await get(page, base, "design/foundry/")
            assert await page.locator("#design-flow .flow-nodes li").count() == 5
            assert await page.locator("#design-rules .design-rules > div").count() == 3
            assert await page.locator("#design-captures [data-lightbox]").count() == 3
            await get(page, base, "projects/foundry/")
            await page.locator("[data-lightbox]").first.click()
            assert await page.get_by_role("dialog").is_visible()
            await page.keyboard.press("Escape")
            assert not await page.get_by_role("dialog").is_visible()
            await get(page, base, "play/")
            assert await page.locator("main .project-card").count() == 0
            launchers = page.locator(".play-list a")
            assert await launchers.evaluate_all("links => links.map(a => a.getAttribute('href'))") == [
                "foundry/", "star-chess/"
            ]
            await page.get_by_role("link", name="开始试玩游戏造物局").click()
            assert page.url.endswith("/play/foundry/")
            game = page.frame_locator("iframe")
            dice = game.locator("#diceCount")
            await dice.wait_for()
            assert await game.locator("#board").locator("button, [data-tile]").count() > 0
            await game.get_by_role("button", name="跳过引导").click()
            before = int(await dice.inner_text())
            roll = game.locator('button[data-action="roll"]').first
            await roll.click()
            await game.locator("#diceCount").filter(has_text=str(before - 1)).wait_for()
            await page.wait_for_function("""
              n => JSON.parse(localStorage.getItem('stellar-prototype-plan-1.2'))?.dice === n
              """, arg=before - 1, timeout=15000)
            await page.get_by_role("button", name="重新载入").click()
            assert int(await dice.inner_text()) == before - 1
            await page.reload()
            assert int(await dice.inner_text()) == before - 1
            await page.get_by_role("button", name="全屏体验").click()
            await page.wait_for_function("document.fullscreenElement?.matches('[data-player]')")
            await page.get_by_role("button", name="退出全屏").click()
            await page.wait_for_function("!document.fullscreenElement")
            await game.locator('button[data-action="warehouse"]').first.click()
            assert (await game.locator("#modal-root").inner_text()).strip()
            await game.locator('#modal-root button[data-action="close"]').first.click()
            await game.locator('button[data-action="fusion"]').first.click()
            cards = await game.locator("body").evaluate("""() => CYBERPUNK_EXAMPLE_CODES.map(code =>
                CARDS.find(card => card.code === code).id)""")
            for category, card_id in enumerate(cards):
                await game.locator(f'.fusion-slots > [data-slot="{category}"]').click()
                await game.locator(f'.candidate-panel [data-pick="{card_id}"]').click()
            await game.locator('button[data-action="synthesize"]').click()
            await game.get_by_role("heading", name="相近游戏参考").wait_for()
            assert await game.locator(".reference-illustration").count() == 1
            await game.locator('#ideaIntro').fill('浏览器版论坛发布验证')
            await game.locator('[data-action="publish"]').click()
            await game.locator('.forum-feed').get_by_text('浏览器版论坛发布验证', exact=False).first.wait_for()
            await page.get_by_role("link", name="返回项目详情").click()
            assert page.url.endswith("/projects/foundry/")
            assert issues == [], issues
            print(f"  {len(routes)} direct routes, {len(checked)} linked targets, ordering, archives, filter, lightbox, dice, storage, reload, fullscreen, workshop, return", flush=True)
            await context.close()

            if channel != "msedge":
                for size in ((390, 844), (844, 390), (768, 1024)):
                    mobile = await browser.new_context(
                        viewport={"width": size[0], "height": size[1]}, has_touch=True,
                        is_mobile=size[0] < 500 or size[1] < 500,
                    )
                    page = await mobile.new_page()
                    for route in ("", "about/", "projects/", "projects/star-chess/", "projects/donor-management/", "design/", "design/foundry/", "design/star-chess/", "design/donor-management/", "play/", "play/foundry/", "play/star-chess/"):
                        await get(page, base, route)
                        await ensure_layout(page)
                        if route == "" and size[0] == 390 and args.screenshots:
                            await page.screenshot(path=args.screenshots / f"{channel}-mobile.png", animations="disabled")
                        if route == "play/foundry/" and size == (844, 390):
                            await page.frame_locator("iframe").locator('button[data-action="roll"]').first.wait_for()
                    await mobile.close()
                    print(f"  responsive viewport {size[0]}×{size[1]}", flush=True)
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
