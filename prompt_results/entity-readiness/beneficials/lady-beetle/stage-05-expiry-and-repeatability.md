# Stage 5 — Expiry and repeatability (`lady_beetle`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| 30-day absolute window | `beneficials.ts#releaseBeneficials` (172), `#isActiveBeneficialRelease` (78–87) | source-verified |
| Strongest active release, floored not capped | `#beneficialSuppression` (353–367), `#beneficialFieldFactor` (277–287) | source-verified |
| Cap counts active only | `#releaseBeneficials` (137–143) | source-verified |
| Persistence across tick/year | `field.beneficials` in state, invariants via `assertStateInvariants` | source-verified |

## Complete trace

`isActiveBeneficialRelease` requires same `releasedYearIndex` and `clock.day` between `releasedDay` and `untilDay`, so expiry is deterministic at day+30 (clamped to 365) and releases winter-kill across years. Suppression takes the max efficacy among active releases and floors with `Math.max(0.4, 1−efficacy)` (367) — not a cap. Cap counting uses only active records, so a spent season does not lock the next. Release records live on `field.beneficials` in persisted state and survive ticks; not re-run at runtime. Evidence: source-verified; runtime not probed.

No finding for this stage.
