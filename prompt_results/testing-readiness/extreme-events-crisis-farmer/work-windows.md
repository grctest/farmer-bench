# Work windows

Checks that smoke/lightning work-window flags gate spray/harvest/outdoor work.

## Documented intent
- `lat.md/weather.md#Work windows`, `lat.md/runner-scripts.md`: work windows gate field work.

## Current source
- `workWindowForDay` / `assessWorkWindow` exist (`engine/work-windows.ts:122,193`). `[source-verified]`.
- `assessWorkWindow` is referenced only by observation/observability views (`observe-views.ts:1465,1955`, `tools/registry/observability.ts:2160,2537`, `tools/registry/work-windows.ts:48`); no spray/harvest creation path consumes it. `[source-verified]`.
- `enableWorkWindows` now accepts a `seed` argument (no literal `'farmbench'`). `[source-verified]`.

## Finding
- **EF-2 still open (High):** work windows are advisory, not a field-work gate. `[source-verified]`.

## Resolved
- Earlier literal-seed issue: **fixed**. `[source-verified]`.

## Verdict
Advisory: **pass**. Gate: **gap**.
