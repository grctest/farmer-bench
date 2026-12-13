# Stage 5 - Expiry and repeatability

Verdict: **Fully functional** (source-verified; LW-04 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Window | 35-day persistence | `untilDay = min(365, day + 35)` | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (187) |
| Active predicate | Deterministic expiry | Same year, `day >= releasedDay`, `day <= untilDay` | `beneficials.ts#isActiveBeneficialRelease` (78-87) |
| Strongest release | No multiplicative stacking | `Math.max(strongest, efficacy)` | `beneficials.ts#beneficialSuppression` (368-382) |
| Floor | Floored, not capped | `Math.max(0.4, 1 - 0.3) = 0.7` | `beneficials.ts` (66, 380-382) |
| Cap | Expired releases free the cap | Active filter | `beneficials.ts` (152-158) |
| Persistence | Survives tick and year boundary | State array untouched; year-scoped predicate; invariant bounds `untilDay <= 365` | `src/farmbench/engine/state/invariants-extra.ts` (470-495) |
| Spray | Broad-spectrum insecticide removes it | Surviving-release filter | `src/farmbench/engine/crop-operations.ts` (1102-1119) |
| Second season | Not locked out | Active-only cap; global unique ids | `beneficials.ts` (152-158); `src/farmbench/core/ids.ts` (259-263) |

## Trace

Expiry is a pure function of the clock, shared by the cap, observation, scouting, settlement and the invariant. A new release rewrites the list as `[...active, release]` (`beneficials.ts` 204), pruning inactive history at that moment.

## Findings

### LW-04 - Inclusive window gives 36 active days and a year-boundary clamp (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts` (78-87, 187).
- Why: day 100 -> `untilDay 135`, active through day 135 inclusive = 36 days; releases after day 330 are clamped to 365.
- Fix: `day + persistence - 1`, or document the inclusive boundary and clamp.
- Positive regression: release day 100 -> inactive on day 136.
- Negative regression: release day 340 -> never active next year.

## Regression scenarios

- Positive: release then advance one tick -> record persists, suppression unchanged in-window.
- Negative: past `untilDay` -> view omits it, cap frees a slot, factor 1.
