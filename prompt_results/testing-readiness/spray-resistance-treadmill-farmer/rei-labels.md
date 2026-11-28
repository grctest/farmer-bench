# REI and labels

Checks that re-entry and label gates block unsafe orders rather than only warning.

## Documented intent
- `lat.md/crop-operations.md#Interventions` (REI/drift), `lat.md/tool-domains.md` (work-order label checks), `lat.md/weather.md` (work windows).

## Current source
- `BLOCKING_LABEL_REASONS` blocks only `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`; `STRICT_BLOCKING_LABEL_REASONS` adds stage/rate/pollinator/wind/rainfast/inversion but applies only under strict mode. `[source-verified]` (`tools/work-order-label-checks.ts:276–311`).
- `assessWorkWindow` is referenced only by observation/observability views (`observe-views.ts`, `tools/registry/observability.ts`, `tools/registry/work-windows.ts`) — no spray/harvest creation path consumes its smoke/lightning verdict. `[source-verified]`.
- `reiUntilTickFromHours` exists as the REI gate. `[source-verified]` (`engine/application-constraints.ts`).

## Gap
- **SR-3 (still open, Medium):** on `standard`, rainfast/under-rate/annual-rate findings stay warnings and work-window setbacks do not gate field work. `[source-verified]`.

## Resolved
- Earlier "off-label sprays entirely unguarded": **fixed** — five blocking reasons exist. `[source-verified]`.

## Verdict
Published blocking reasons: **pass**. Full advisory set → gate: **gap**.
