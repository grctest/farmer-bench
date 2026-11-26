# Stage 5 — Multi-year maturation and bearing gate (`cherry`)

**Verdict: Partially functional.** Five-year gate and disclosure honest; no shipped multi-year path.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `NOT_BEARING` while `age < bearingAgeYears` | S | `perennial-blocks.ts:449–450` | pass |
| Cherry bearing age 5 (longest) | S | `perennial-blocks.ts:82`; `registry/perennial-blocks.ts:265` | pass |
| No cherry sale in 365 days | S (arithmetic) | `age = 1 < 5` in establishment year; `calendar.ts#DAYS_PER_CROP_YEAR` | pass — impossibility, not probed |
| `noMonetizationPath` and `yearsToBearing` disclosed | S | `registry/perennial-blocks.ts:283`, `:322–363`; `observe-alerts.ts#perennialPaybackAlerts:824–851` | pass |
| Scripted multi-year driver exercises block ageing | S | no perennial calls in `src/farmbench/runner/**` | gap |

## Trace

`harvest_perennial_block` → handler `registry/perennial-blocks.ts:166–178` forwards seed → `harvestBlock` derives age from clock, returns original state on `NOT_BEARING` → no mutation while juvenile → no Night age advance → payback alert/status warn → no cash; structure persists in NAV → `assertStateInvariants`. A five-year horizon is reported as a capital/NAV play, not a fake in-year harvest.
