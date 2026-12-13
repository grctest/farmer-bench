# Stage 5 - Neutrality

Verify fields without releases, expired releases, winter/year rollover, and absent greenhouse seams remain neutral and replay-stable.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Case | Source evidence | Result |
|---|---|---|
| No releases at all | `beneficialFieldFactor` (`beneficials.ts:283-303`) returns `1` when no active release matches; `cropRelevantBeneficialSuppression` starts at `1` and only takes minima with per-guild factors (`:335-357`); `beneficialSuppression` returns `1` when `strongest === 0` (`:380-382`). | Exact 1. |
| Release targets a non-settled guild | With `activePestIds = [settledProfile.id]`, a guild outside the list narrows to empty and returns `1` (`:342-344`). | Exact 1. |
| Expired release | `isActiveBeneficialRelease` requires `clock.day <= untilDay` and the same `releasedYearIndex` (`:78-87`); expired records are filtered before any math. | Exact 1. |
| Winter/year rollover | Same predicate: a prior-year record is inactive on day 1 of the next year; the cap counts active only, so the prior season cannot block a new one (`:152-158`). | Fresh season. |
| No greenhouse seam | `greenhouseSettlementDiseaseFactor` is only called when `field.greenhouseClimate !== undefined` (`agronomy.ts:1694-1700`), otherwise the disease factor is exactly 1. `advanceGreenhouseNight` skips fields without the seam (`greenhouse-climate.ts:398-400`). | Exact 1. |
| No wildlife seam | Not this persona; the wildlife factor is a separate trailing multiplier (`agronomy.ts:1693`). | Unchanged. |
| Replay stability | Pressure draws come from seeded streams; release records are plain dated data with deterministic ids from `uniquePrefixedId('BEN', taken)` over fields in state order (`src/farmbench/core/ids.ts:259-263`). | Deterministic. |

## Notes

- No hidden global state: the factor is a pure function of the field records and the clock.
- A run without releases is bit-identical to the pre-beneficial engine, which is the documented design intent (`src/farmbench/engine/beneficials.ts:1-9`, `lat.md/precision-agronomy.md#Beneficial insects`).
