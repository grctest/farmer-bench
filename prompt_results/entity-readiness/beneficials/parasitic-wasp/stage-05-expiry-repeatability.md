# Stage 5 - Expiry and repeatability

**Scenario:** seed `wasp-audit-2026`, standard ruleset, corn on `F-001`, one release in the vegetative window and a second release after expiry; a second season after the year boundary. Not run.
**Verdict:** partial. Expiry is deterministic and inclusive, the strongest active release wins, the floor is a floor, and records survive ticks and the year boundary. The year-boundary clamp truncates late releases, expired records are pruned on the next release, and BEN ids can be recycled.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| 25-day window expires deterministically | pass | source-verified | `beneficials.ts#isActiveBeneficialRelease` 75-84 (`day >= releasedDay && day <= untilDay && same year`); `untilDay = min(365, day + 25 - 1)` 183 |
| Window is inclusive and exactly 25 days when unclamped | pass | source-verified | active days = `untilDay - releasedDay + 1`; `daysRemaining = untilDay - day + 1` (`activeBeneficialReleaseView` 267); committed test `tests/unit/engine/beneficial-window.test.ts` 18-51 |
| Strongest active release drives suppression | pass | source-verified | `#beneficialSuppression` 361-375 |
| Floored (`Math.max`) not capped | pass (inert) | source-verified | 376-378 |
| Records persist across a tick | pass | source-verified | fields are spread through the agronomy pass (`agronomy.ts` 2062-2088) and `advanceFieldCrop` (`crop-completion.ts` 1848-1928) |
| Records persist across the year boundary | pass | source-verified | no year-boundary sweep removes `field.beneficials`; the active predicate simply returns false (`isActiveBeneficialRelease` 80-82) |
| Cap frees in the next season | pass | source-verified | active-only cap count (`releaseBeneficials` 148-154); invariant checks active only (`invariants-extra.ts` 485-497) |
| Expired record kept for history | fail | source-verified | `releaseBeneficials` writes `[...active, release]` (200), dropping every expired record; spray kill also removes records (`crop-operations.ts` 1111-1128) |
| Release ids never recycled | fail | source-verified | `core/ids.ts#uniqueBeneficialReleaseId` (396-400) delegates to `#uniquePrefixedId` (343-357), which is max+1 over the *current* list; no high-water mark (contrast `#nextSequenceAfter` 363-379, whose comment says "Pruning a record cannot recycle its id") |

## Complete trace

| Layer | Observed | Exact source symbol | Evidence class |
|---|---|---|---|
| Tool/schema | expiry is not an argument; a release after expiry is a new call | `field-work.ts` 1724 | source-verified |
| Registration/availability | no expiry-specific gate | `registry.ts#availableToolsForState` 1054-1088 | source-verified |
| Handler | duplicate guard only for same-day same organism | `field-work.ts` 1745-1759 | source-verified |
| Engine mutation | append active records, prune the rest | `beneficials.ts` 178-200 | source-verified |
| Scheduler/Night caller | the agronomy tick re-evaluates the window every phase | `agronomy.ts` 1691-1755 | source-verified |
| Persisted state/invariants | `untilDay` in `[releasedDay, 365]`; unique current ids; active count <= 6 | `invariants-extra.ts` 485-513 |
| Observation | `daysRemaining`; expiry alert within 3 days | `beneficials.ts` 267; `observe-alerts.ts#beneficialExpiryAlerts` 1146-1163 |
| Ledger/NAV settlement | none at expiry; the suppression simply stops | `beneficialSuppression` 361-379 | source-verified |

## Findings touched

- **WSP-09 (Low):** a release on day 341 gets the full 25 days (until day 365), but a release on day 350 is truncated to 16 days and a release on day 365 to one day, with no notice or rejection. `isActiveBeneficialRelease` also keys on `yearIndex`, so the window can never cross the boundary even if `untilDay` were extended. Fix: store an absolute end day (or `untilYearIndex`) and compute remaining days on `absoluteRunDay`, or refuse/warn at release when the remaining year is shorter than the persistence.
- **WSP-05 (Medium):** expired records are pruned on the next release and BEN ids are minted from the surviving list, so a new season can mint `BEN-001` again. The release record also stores no efficacy/persistence snapshot; settlement reads today's `BENEFICIAL_PROFILES` row.
- **WSP-10 (Low):** the `MIN_SUPPRESSION` floor is unreachable with the published efficacies.
- Repeatability is otherwise sound: two seasons do not inherit an active cap or suppression, and the record list is bounded in practice (at most the active set plus one).
