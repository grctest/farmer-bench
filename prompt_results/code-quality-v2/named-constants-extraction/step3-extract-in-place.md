# Step 3 — Extract in place

Proposals only. Each constant stays in the module that owns the rule; value, comparison direction and message text are preserved.

## Proposed extractions (text only; not applied)

**`src/farmbench/catalog/crops.ts:262-266` — reuse, do not create**
```
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
// in withinPlantingWindow:
if (!Number.isInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
  throw new RangeError(
    `day must be an integer within 1-${String(DAYS_PER_CROP_YEAR)}`,
  );
}
```
`core` is below `catalog` in `scripts/check-architecture.ts#LAYER_ORDER`, so the import direction is legal. Value stays 365; error text stays semantically identical.

**`src/farmbench/engine/agronomy.ts:488` — two constants in the owning module**
```
/** Spray-drift re-entry window; Purpose: ages drift entries before a field
 *  can be worked again; Owner: engine/agronomy.ts; Sync: days, crop-year
 *  coordinates; keep <= with the entry timestamp comparison. */
const SPRAY_DRIFT_REENTRY_DAYS = 21;
// comparison becomes:
now - (entry.yearIndex * DAYS_PER_CROP_YEAR + entry.day) <= SPRAY_DRIFT_REENTRY_DAYS
```
Import `DAYS_PER_CROP_YEAR` from `core/calendar.ts` for the stride (core < engine, legal). Do not reorder the fold or the comparison.

**`src/farmbench/catalog/labour.ts:50`**
```
/** Owner-operator daily cap; unit hours/day; catalog authority, not physics. */
const MAX_OWNER_OPERATOR_HOURS_PER_DAY = 24;
```

**`src/farmbench/catalog/loader.ts:503`**
```
/** Frozen opening-scenario lease anchor; unit acres; golden-identical by contract. */
const OPENING_LEASE_ACRES = 40;
```

**`src/farmbench/cli/args.ts` (new shared owner)**
```
/** Maximum characters accepted for a --seed value across CLI commands. */
export const MAX_SEED_CHARS = 128;
```
Then `cli/commands/run.ts:13` and `cli/commands/smoke.ts:17` both reference `MAX_SEED_CHARS`; `cli` imports `cli/args.ts` already (run.ts:12 imports flag helpers), so no new boundary.

## Explicitly not extracted

`cli.ts` `args.length !== 2|3|5` (argument shape, not a rule), `core/rng.ts:140` bit mask, and the calibrated catalog values tagged `estimate`/`low` — those must keep their provenance blocks (`CONTRIBUTING.md:62-64`) and must not be promoted to truth by naming them.
