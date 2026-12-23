"""Read the visible tables in an approved portfolio workbook. Does not modify Excel files."""
import argparse
import json
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter


def display(cell):
    value = cell.value
    if cell.data_type == 'e':
        raise ValueError(f'Excel error in {cell.coordinate}')
    if value is None:
        return ''
    if isinstance(value, (float, int)):
        fmt = {'0%': '.0%', '0.0%': '.1%', '#,##0.00': ',.2f', '0.00': '.2f'}.get(cell.number_format)
        if fmt:
            return format(value, fmt)
        if isinstance(value, float):
            return format(value, '.15g')
    return str(value)


def snapshot(sheet):
    # These two workbooks use horizontal merges only, including title rows.
    merges = {}
    for area in sheet.merged_cells.ranges:
        if area.max_row != area.min_row:
            raise ValueError(f'Unsupported vertical merge {area}')
        merges[area.min_row, area.min_col] = area.size['columns']
    cols = [i for i, col in enumerate(sheet.columns, 1)
            if any(c.value is not None for c in col) and not sheet.column_dimensions[get_column_letter(i)].hidden]
    rows = []
    title = ''
    for index, row in enumerate(sheet.rows, 1):
        if sheet.row_dimensions[index].hidden:
            continue
        if index == 1 and merges.get((1, 1)) == sheet.max_column:
            title = display(row[0])
            continue
        line = []
        end = 0
        for col in cols:
            if col <= end:
                continue
            text = display(row[col - 1])
            span = merges.get((index, col), 1)
            end = col + span - 1
            line.append({'text': text, 'span': span} if span > 1 else text)
        if any(line):
            rows.append(line)
    return dict(name=sheet.title, title=title, columns=rows[0], rows=rows[1:])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', choices=['foundry', 'star-chess'])
    parser.add_argument('source', type=Path)
    args = parser.parse_args()
    book = load_workbook(args.source, data_only=True)
    for sheet in load_workbook(args.source):
        for row in sheet:
            for cell in row:
                if cell.data_type == 'f' and book[sheet.title][cell.coordinate].value is None:
                    raise ValueError(f'Recalculate {sheet.title} {cell.coordinate} in Excel before importing.')
    data = [snapshot(s) for s in book if s.sheet_state == 'visible']
    dest = Path(__file__).resolve().parents[1] / 'content' / f'{args.project}-sheets.json'
    dest.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print([(s['name'], len(s['columns']), len(s['rows'])) for s in data])
