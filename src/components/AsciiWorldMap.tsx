import { memo, useMemo } from 'react';
import { cellCenter, daylight, gridCell, subsolarPoint, sunAltitude, type Coords, type Daylight } from '../data/worldClock';
import { LAND_ROWS, MAP_GRID } from '../data/worldClockData';

export interface MapPin {
  glyph: string;
  zone: string;
  name: string;
  home: boolean;
  coords?: Coords;
}

type Token = { cls: string; text: string } | { pins: MapPin[] };

const CELL_CLASS: Record<'land' | 'sea', Record<Daylight, string>> = {
  land: { day: 'text-brand', twilight: 'text-brand/50', night: 'text-zinc-700' },
  sea: { day: '', twilight: 'text-zinc-700', night: 'text-zinc-800' },
};

// JetBrains Mono advances 0.6em per glyph, so the grid is cols * 0.6em wide.
const FIT_WIDTH = `clamp(4px, calc(100cqw / ${MAP_GRID.cols * 0.6 + 0.5}), 15px)`;

function buildGrid(now: number, pins: readonly MapPin[]): Token[][] {
  const sun = subsolarPoint(now);
  const pinCells = new Map<string, MapPin[]>();
  for (const pin of pins) {
    if (!pin.coords) continue;
    const { row, col } = gridCell(pin.coords);
    const key = `${row}:${col}`;
    pinCells.set(key, [...(pinCells.get(key) ?? []), pin]);
  }

  return LAND_ROWS.map((landRow, row) => {
    const tokens: Token[] = [];
    for (let col = 0; col < MAP_GRID.cols; col++) {
      const cellPins = pinCells.get(`${row}:${col}`);
      if (cellPins) {
        tokens.push({ pins: cellPins });
        continue;
      }
      const land = landRow[col] === '#';
      const light = daylight(sunAltitude(cellCenter(row, col), sun));
      const cls = CELL_CLASS[land ? 'land' : 'sea'][light];
      const text = land ? '#' : light === 'day' ? ' ' : '.';
      const last = tokens.at(-1);
      if (last && 'cls' in last && last.cls === cls) last.text += text;
      else tokens.push({ cls, text });
    }
    return tokens;
  });
}

function pinClass(pins: MapPin[], active: string | null) {
  if (pins.some((pin) => pin.zone === active)) return 'bg-zinc-100 text-zinc-950';
  return pins.some((pin) => pin.home) ? 'bg-btop-net text-btop-bg' : 'bg-btop-cpu text-btop-bg';
}

const AsciiWorldMap = memo(function AsciiWorldMap({
  now,
  pins,
  active,
  label,
}: {
  now: number;
  pins: readonly MapPin[];
  active: string | null;
  label: string;
}) {
  const grid = useMemo(() => buildGrid(now, pins), [now, pins]);

  return (
    <figure role="img" aria-label={label} className="overflow-x-auto px-2 py-3 [container-type:inline-size]">
      <pre aria-hidden="true" className="mx-auto w-max font-mono leading-none" style={{ fontSize: FIT_WIDTH }}>
        {grid.map((tokens, row) => (
          <div key={row}>
            {tokens.map((token, i) =>
              'pins' in token ? (
                <span key={i} title={token.pins.map((pin) => pin.name).join(', ')} className={`font-bold ${pinClass(token.pins, active)}`}>
                  {token.pins.length > 1 ? '+' : token.pins[0]?.glyph}
                </span>
              ) : (
                <span key={i} className={token.cls}>
                  {token.text}
                </span>
              ),
            )}
          </div>
        ))}
      </pre>
    </figure>
  );
});

export default AsciiWorldMap;
