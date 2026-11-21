# Stage 5 — Budget and labs

Agent goal: set a head-day forage budget, see cover days, order a lab test and read the result after the shared latency; quality should affect price.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise`: `setForageBudget` records head-day intent, `forageCoverDays` reports cover, and lab results resolve "after the shared latency rule from `information-programs#Physical letters and light triage`". `lat.md/livestock-systems.md#Nutrition and growth` says rations consume hay; `lat.md/information-programs.md#Physical letters and light triage` describes the lab-report letter with delayed result.

## What works now (verified on seed 1)

- `manage_forage {action:'budget', targetHeadDays:365, note:...}` succeeds, stores the record and returns `coverDays: 0` (`src/farmbench/engine/forage.ts#setForageBudget` at :531-556; tool at `src/farmbench/tools/registry-work-order-forage.ts:76-99`). With no hay, `forageAlerts` raises `forage:cover` (`src/farmbench/engine/forage.ts:617-629`).
- Probe: `manage_forage {action:'test', lotId}` charges 4,500¢ (`FORAGE_TEST_COST_CENTS`, `src/farmbench/engine/forage.ts:69`) and records a pending test. With the S2 night-pass fix now in place, the result resolves without any of v1's diagnostic labour patch: the injected-seam probe showed `rfv: 92` at `resultDay: 4` and `testedRfv: 92` on the lot (`src/farmbench/engine/forage.ts:301-315`). The `test` action, charging and delayed noisy RFV are implemented and reachable.
- `manage_forage status` reports `pendingTests` and each lot's `testedRfv` (`src/farmbench/tools/registry-work-order-forage.ts:114-125`).

## What is broken or missing now (current source)

- **S6 (still-open, High; partial fix):** the lab result now arrives, but it has no economic consequence. `testedRfv` is written only in `src/farmbench/engine/forage.ts:309-315` and read only by `manage_forage status` (`src/farmbench/tools/registry-work-order-forage.ts:121`); a repository-wide search finds **no** sale, price, quality or NAV path reading it. `baleForage` fixes `valueCentsPerKg` once at bale time from `qualityPct`/moisture (`src/farmbench/engine/forage.ts:350-357`), and `market-sale-paths.ts` has no hay/forage grade handling. A lab result therefore cannot change revenue.
- The documented letters/latency coupling is still a doc/implementation mismatch: `testForageLot` uses its own `FORAGE_TEST_TURNAROUND_DAYS = 3` (`src/farmbench/engine/forage.ts:70`, `:502-503`), while `letters.ts` publishes a `lab_report` template with `dueDays: 4` and `requiredAction: 'test_forage'` (`src/farmbench/engine/letters.ts:16-23`). No code path connects forage tests to `letters.ts`. This contradicts `lat.md/crops.md#Forage enterprise`.
- There is no `test_forage` tool action; `manage_forage {action:'test'}` is the only way to order a test.
- **S9 (still-open, Medium):** `HAY_KG_PER_HEAD_DAY = 0.03` (`src/farmbench/engine/forage.ts:73`) is uncalibrated (30 g/head/day). The opening herd is 60 layers, giving a 1.8 kg/day need; a single ~500,000 kg bale would report ~278,000 days of cover via `forageCoverDays` (`src/farmbench/engine/forage.ts:578-582`). Compare `src/farmbench/engine/grazing.ts#winterRationForHousing` for realistic per-head allowances. Cover numbers are meaningless for planning.

## Exact fixes

- Feed `testedRfv`/`qualityPct` into a hay sale price path (stage 6) — e.g. a quality multiplier applied by the new hay settlement route — so two lots with different RFV settle at different revenue.
- Either wire `testForageLot`'s result day to the shared `letters.ts` latency (`LETTER_TEMPLATES.lab_report.dueDays`) and expose a `test_forage` action/route, or correct `lat.md/crops.md#Forage enterprise` to state the forage seam uses its own `FORAGE_TEST_TURNAROUND_DAYS`.
- Calibrate `HAY_KG_PER_HEAD_DAY` against `src/farmbench/engine/grazing.ts#winterRationForHousing` per species, or make the allowance a caller-supplied parameter to `setForageBudget`.

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#setForageBudget`, `#forageCoverDays`, `#testForageLot`
- `lat.md/information-programs.md#Physical letters and light triage` → `src/farmbench/engine/letters.ts#LETTER_TEMPLATES`
- `lat.md/livestock-systems.md#Nutrition and growth` → `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS`
