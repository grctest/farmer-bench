# Stage 5 — Multi-year maturation and bearing gate (`grape`)

**Verdict: Partially functional.** Gate and disclosure are honest; no committed multi-year scripted path reaches bearing.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `NOT_BEARING` while `age < bearingAgeYears` | S | `perennial-blocks.ts:449–450` | pass |
| Grape bearing age = 3 | S | `perennial-blocks.ts:50`; `registry/perennial-blocks.ts:265` | pass |
| No grape sale in a 365-day run | S (arithmetic) | `core/calendar.ts#DAYS_PER_CROP_YEAR`; `age = 1 < 3` in establishment year | pass — impossibility, not probed |
| `noMonetizationPath: true` and `yearsToBearing` disclosed | S | `registry/perennial-blocks.ts:283`, `:322–363`; `observe-alerts.ts#perennialPaybackAlerts:824–851` | pass |
| Shipped multi-year driver exercises block ageing | S | grep of `perennial` in `src/farmbench/runner/**` finds only NAV result fields | gap |

## Trace

`harvest_perennial_block` (order 150.5) → handler `registry/perennial-blocks.ts:166–178` forwards `context.seed` → `harvestBlock` computes age from `clock.yearIndex − establishedYearIndex + 1` and returns original state on `NOT_BEARING` → no engine mutation while juvenile → no Night age advance (age is derived from the clock) → payback alerts and status warn the agent → no cash posts; structure persists in NAV → `assertStateInvariants` holds. A three-year horizon is reported as a capital/NAV play, not a fake in-year harvest.
