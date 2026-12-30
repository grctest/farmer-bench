# Long-season accumulation

**Scope:** does a fixed-seed year of accumulated conversions avoid fractional or unsafe values?

## Runtime evidence (seed 1)

- **P7 (runtime-probed):** starting from the seed-1 opening state (`cashCents 10000000`), ran 8 ticks across days 1–3 via `end_phase` ×3 then `end_day`, twice:
  - Zero fractional inventory quantities, zero negative quantities, zero non-safe-integer money values at every checkpoint.
  - `cashCents` moved `10000000 → 9859347 → 9857697` (all safe integers).
  - Note on the clock: after the Night close the phase is `reflection`; calling `end_phase` there returns `PHASE_NOT_ALLOWED` (probe 07b), so the driver must use `end_day` to reach the next morning.
- **Committed reference (seed 1, year-scale):** `docs/reference/scripted-year-baseline.json` records a 365-day `completed` run for seed `1`:
  - `openingNavCents 35110638`, `terminalNavCents 12064668`, `profitCents -23045970`, `harvestedCropLots 0`, `finalHash 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
  - The artifact has no safe-integer or fractional-quantity fields and `harvestedCropLots: 0`, so it did not exercise any mass conversion.
- **P3 / P8b (runtime-probed):** as soon as a mass conversion or rate application happens, fractional quantities are written and survive the hub check. Nothing in the state/invariant layer would round or reject them later, so accumulation over a year would carry and compound them (e.g. repeated fertiliser applications leave increasing fractional lbs; repeated grading retains fractional cwt).

## What works

- Passive simulation ticks (weather, biology, finance) do not create fractional or unsafe inventory/money values in the checked window.
- Every money field observed stayed a safe integer.
- The simulation is deterministic at seed 1 across re-runs.

## What is broken or missing

- A clean seed-1 year cannot demonstrate the quantity invariant because the committed baseline is crop-less (`harvestedCropLots: 0`) and does not record quantity-integrity evidence.
- The fractional paths are deterministic and repeatable: any year that does harvest and grade/fertilise will accumulate non-integer quantities (see 02/03/08). "Long-season accumulation" therefore fails the quantity half of the lens, not because of drift but because fractional writes happen on the first conversion.

## Fix

- Add a safe-integer/quantity audit summary to the annual reference artifact (count of lots with non-integer quantity, rounding events, invariant rejections) so a year-scale regression is observable.
- Round at the storage boundary (02/03) so accumulation stays integral for the whole year.
- When running a full live year in CI, add a per-tick check that counts exempt-vs-non-exempt fractional quantities.

## Status

- Evidence class: `source-verified` + `runtime-probed` (P7, P3, P8b) + `committed-reference`
- Outcome: **clean ticks pass; conversions break the quantity invariant immediately; no year-scale live probe run (see [verification.md](verification.md#limitations))**.

