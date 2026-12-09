export interface MapFieldInput {
  readonly id: string;
  readonly label: string;
  readonly crop?: string;
  readonly stage?: string;
  readonly acres?: number;
}

export interface MapBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface MapRect {
  readonly id: string;
  readonly field: MapFieldInput;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface SizedField {
  readonly field: MapFieldInput;
  readonly size: number;
}

function totalSize(items: readonly SizedField[]): number {
  return items.reduce((total, item) => total + item.size, 0);
}

function toRect(field: MapFieldInput, bounds: MapBounds, gap: number): MapRect {
  const half = gap / 2;
  return {
    id: field.id,
    field,
    x: bounds.x + half,
    y: bounds.y + half,
    width: Math.max(0.6, bounds.width - gap),
    height: Math.max(0.6, bounds.height - gap),
  };
}

function split(
  items: readonly SizedField[],
  bounds: MapBounds,
  gap: number,
): MapRect[] {
  if (items.length === 0) return [];
  const first = items[0];
  if (first === undefined) return [];
  if (items.length === 1) return [toRect(first.field, bounds, gap)];
  const sum = totalSize(items);
  let accumulated = 0;
  let splitIndex = 1;
  for (const [index, item] of items.entries()) {
    accumulated += item.size;
    if (accumulated >= sum / 2) {
      splitIndex = index + 1;
      break;
    }
  }
  splitIndex = Math.min(Math.max(1, splitIndex), items.length - 1);
  const left = items.slice(0, splitIndex);
  const right = items.slice(splitIndex);
  const leftSize = totalSize(left);
  const ratio = sum === 0 ? 0.5 : leftSize / sum;
  if (bounds.width >= bounds.height) {
    const width = bounds.width * ratio;
    return [
      ...split(left, { ...bounds, width }, gap),
      ...split(
        right,
        {
          x: bounds.x + width,
          y: bounds.y,
          width: bounds.width - width,
          height: bounds.height,
        },
        gap,
      ),
    ];
  }
  const height = bounds.height * ratio;
  return [
    ...split(left, { ...bounds, height }, gap),
    ...split(
      right,
      {
        x: bounds.x,
        y: bounds.y + height,
        width: bounds.width,
        height: bounds.height - height,
      },
      gap,
    ),
  ];
}

/** Deterministic area-weighted treemap: bigger fields get bigger rectangles. */
export function layoutFields(
  fields: readonly MapFieldInput[],
  bounds: MapBounds,
  gap = 0.6,
): MapRect[] {
  const sized = fields
    .map((field) => ({
      field,
      size: Math.max(0.001, field.acres ?? 1),
    }))
    .sort((left, right) => right.size - left.size);
  return split(sized, bounds, gap);
}
