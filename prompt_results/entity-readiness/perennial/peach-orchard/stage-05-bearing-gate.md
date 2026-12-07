# Stage: Multi-year maturation and the bearing gate

Verdict: **Fully functional**

The age gate correctly refuses harvest before bearing and the horizon limit is disclosed honestly.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| `NOT_BEARING` while age < bearingAgeYears | `#harvestBlock` (863-864) | Executed | source-verified |
| establishment-day guard | 865-870 | Executed | source-verified |
| profile declares no in-horizon monetization | `get_perennial_profiles` (495-498) | Observable | source-verified |
| status warns payback beyond horizon | `get_perennial_status` (556-572) | Observable | source-verified |
| payback alert | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` (1008-1034) | Observable | source-verified |

Trace: age = `clock.yearIndex - establishedYearIndex + 1`; for peach bearing age is 3, so the first legal harvest is in calendar year established+3-1. Arithmetic over the fixed 365-day horizon: a block established in year Y cannot reach bearing inside a single-year run, so no peach fruit lot and no peach sale can occur in one run. This is stated, not hidden: `noMonetizationPath` is true for every profile with bearingAgeYears > 1, and both the status tool and the payback alert disclose it. Economic reality per acre: 15,000 lb x 50c = 750,000c annual realizable value against 1,500,000c establishment, i.e. about 2.00 bearing-years of gross revenue to repay capital before any care cost. No runtime probe was performed; the arithmetic is source-derived.
