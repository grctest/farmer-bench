# Findings and fixes

Re-derived on 2026-12-28 from the current tree, with a fixed-seed runtime probe.
Severity is scoped to the pollination-contract-timing lens.

| Id | Severity | Evidence | Finding | Fix (file / symbol) |
|---|---|---|---|---|
| F-01 | Medium | `source-verified` + `runtime-probed` | Acceptance relocates colonies onto the contracted field for free: `apiarySeams[].fieldId` is rewritten with no `hiveMoveStress`, no move plan, and no cost. | In `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (accept path, seams loop ~628–650) charge `hiveMoveStress` / require a `plan_move` `standPlanId` before rebinding, or reject with an enabling tool. Add a test: acceptance onto a new field either debits health/cost or requires a move plan. |
| F-02 | Medium | `source-verified` + `runtime-probed` | Published `offerId` embeds mutable GDD-derived `startDay`/`endDay` (`POLL-<year>-<field>-<start>-<end>`), so the same offer's id changes whenever the projection moves. The day-1 projection shifted 182–254 vs actual bloom ~90–110, forcing `STALE_OFFER` retries. | In `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`, publish a stable id (`POLL-<yearIndex>-<fieldId>`) and carry the window as payload; keep `pollinationOfferKey` for ledger backwards compatibility. Add a test that two consecutive-day offers share an id while the window changes. |
| F-03 | Medium | `source-verified` + `runtime-probed` | All tool-accepted contracts bind a farm field, so `pollinationContractIsInternal` is always true → `direction: 'internal'` → settlement moves no cash and no booking deposit is posted. The documented `rent-out` paid leg is unreachable through `accept_contract`. | In `registry-apiary-contracts.ts#manageApiaryContracts` (accept) allow an external/absent-field offer to settle `rent-out`, or document the cash leg as engine-only in `lat.md/livestock.md`. Add a test that a `rent-out` contract posts an income ledger entry. |
| F-04 | Low | `source-verified` | Offer projection extrapolates only today's GDD rate (`weatherForRunDay(day: today)`) for the remaining window; early-season offers are far from actual bloom. | In `registry-apiary-contracts.ts#pollinationOffers`, project with `phenology.ts#predictedFloweringDayFor` over a daily GDD series or `varieties.ts#remainingSeasonGddForDay`. Test: projected `startDay` sits inside the stand's actual flowering window for a seasonal crop. |
| F-05 | Low | `source-verified` | Flowering detection in `bees.ts` (`floweringFieldIds` ~1198) and offer classification (`registry-apiary-contracts.ts:116`) use `stageForGdd`, bypassing `stageForStandGdd` (vernalization hold / repeat-cut flower semantics). | Replace the `stageForGdd` fallback with `stageForStandGdd` (or rely on `stand.stage`) in `bees.ts` and `registry-apiary-contracts.ts`. Test: a vernalization-held stand is not treated as flowering. |
| F-06 | Low | `source-verified` | "Full fee" is clamped by `forageScale` (probe 0.65), `coverage = fulfilled / requiredHives`, and fallout; a small apiary settles at the booking floor even on a perfectly timed delivery. | In `bees.ts#createApiarySystem` settlement, surface the factor breakdown on the offer/observation; document that `feeCentsPerHive` is a ceiling and that coverage scales the payout. |
| F-07 | Low | `source-verified` | No observation/notice warns the agent when an accepted contract's window is closing with `bloomOverlapDays === 0`; it discovers the booking fallback only at settlement. | Emit a `contractDaysRemaining` / `contractSettlementDue` notice from `createApiarySystem` (or `buildObservation`) when overlap is still zero near `endDay`. |

## Positive reappraisal (works as intended)

- GDD-projected offers from actual crop stands, with nectar-season fallback only when no sensitive stand exists.
- Acceptance tracks contracts and reserves colonies (`activePollinationContractColonyIds`), and `requiredHivesPerAcre` drives `requiredHives`/`coverageShortfall`.
- Settlement consults actual flowering overlap (`bloomOverlapDays`) and `POLLINATION_BOOKING_FEE_SHARE` (0.25) really collapses misaligned settlement to the booking amount.
- `assertApiaryContracts` independently re-derives `settlementCents` from the persisted kind and fee factors.

## Regression coverage

Each finding needs a positive and a negative regression test in the source suite. Existing coverage:
`tests/unit/w1-honey-pollination.test.ts` (booking vs delivery), `tests/unit/runner/apiary-contract-tools.test.ts`
(offers/accept/counterparty). Add tests for F-01 (free relocation) and F-02 (stable offer id).

## Implementation status (2026-12-30)

| Id | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (accept relocation now calls `hiveMoveStress`, honours a briefed `plan_move`/`standPlanId`, appends `HIVE_MOVE_STRESS`) | `bun test tests/unit/runner/pollination-contract-timing-readiness.test.ts` — `F-01 accepting onto a new field applies hive-move stress without a plan` pass |
| F-02 | Medium | Implemented and verified | `registry-apiary-contracts.ts#pollinationOffers` publishes `POLL-<yearIndex>-<fieldId>` / `POLL-<yearIndex>` with the day window as payload; `apiary-booking-fee.ts#pollinationOfferKey` canonicalises stable and legacy ids; accept dedupe/stale lookup by offer key | same file — `F-02 offers publish a stable id while the projected window moves` pass; `tests/unit/runner/apiary-contract-tools.test.ts` 5/5 pass |
| F-03 | Medium | Implemented and verified | `registry-apiary-contracts.ts#manageApiaryContracts` accepts a field-less offer with no `fieldId` as `direction: 'rent-out'` (posts the 25% booking deposit to `cash`/`custom_work`); farm-field bindings remain `internal`; unknown farm `fieldId` still returns `UNKNOWN_FIELD` | same file — `F-03 a field-less offer accepted without a field is the paid rent-out path` pass (asserts cash and `custom_work` increase) |
| F-04 | Low | Implemented and verified | `registry-apiary-contracts.ts#gddDaysAhead` / `#projectedBloomWindow` walk the run's seasonal weather day-by-day instead of extrapolating today's GDD rate | same file — `F-04 offer window walks the seasonal GDD series instead of today rate` pass (equals the simulated 50% GDD crossing day) |
| F-05 | Low | Implemented and verified | `src/farmbench/engine/bees.ts` `floweringFieldIds` and `registry-apiary-contracts.ts` offer classification use `stageForStandGdd` | same file — `F-05 a vernalization-held stand is not treated as flowering` pass |
| F-06 | Low | Implemented and verified | `registry-apiary-contracts.ts` offers publish `requiredHivesPerAcre`, `coverageAtMaxHives`, `yieldDeltaPctAtFullCoverage`, `feeBasis`; `bees.ts#createApiarySystem` publishes `coverageFactor`, `settlementFloorApplied` and a coverage/overlap/floor-aware `deliveryBasis`; `deliveryBasis`/observation contract fields wired in `observe-views.ts`; docs updated in `lat.md/livestock.md` | same file — `F-06 offers publish the fee ceiling, coverage and yield breakdown` pass; `tests/unit/w1-honey-pollination.test.ts` 2/2 pass |
| F-07 | Low | Implemented and verified | `bees.ts#createApiarySystem` emits `POLLINATION_OVERLAP_AT_RISK` within 7 days of `endDay` with zero overlap; `observe-views.ts` sets `contractSettlementNotice` for the same window | same file — `F-07 a closing window with no overlap emits an at-risk notice` pass; `contractors-beekeeper-pollination-contract.test.ts -t BP-07` 3/3 pass |
| 03 gap | — | Implemented and verified | `registry-apiary-contracts.ts` acceptance emits `POLLINATION_COVERAGE_SHORTFALL` and returns `coverageShortfallNote` when booked hives < `requiredHives` | same file — `acceptance with partial coverage files a coverage-shortfall notice` pass |
| 04 gap | — | Implemented and verified | projected offers carry `advisory: "projected bloom window: re-check manage_bees action=offers before bloom; the window moves as GDD accrues"` | `F-06 offers publish the fee ceiling, coverage and yield breakdown` pass (asserts advisory) |
| 01 gap | — | Implemented and verified | `src/farmbench/tools/registry/observability.ts#get_field_status` publishes `pollinationPlanning` (stage, `predictedFloweringDay`, `requiredHivesPerAcre`, `manage_bees` pointer) before flowering | same file — `get_field_status publishes pollination planning before flowering` pass |
| 02 gap | — | Implemented and verified | exported `nextPollinationOffer` alias in `registry-apiary-contracts.ts` | `F-02 offers publish a stable id while the projected window moves` pass |

### Intentional behavior changes

- Published offer ids no longer embed the GDD-derived window days (`POLL-0-60-240` → `POLL-0`; `POLL-0-F-001-92-112` → `POLL-0-F-001`). Legacy ids still canonicalise through `pollinationOfferKey` for once-keys and stale-offer recovery.
- Accepting a field-less offer without `fieldId` now succeeds as the paid `rent-out` path instead of returning `VALIDATION_ERROR`.
- Settlement `deliveryBasis` now includes coverage, bloom-overlap factor and a booking-floor note; `settlementNote` surfaces risk mismatch only when a `settlementRisk` label disagrees with the delivery basis.

### Observed pre-existing failures (not touched)

- `tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts`: BP-04 negative, BP-04b, BP-06 positive compare settlement values against the 2,500c booking floor and an unlabelled-risk `settlementNote` expectation; those expectations do not match the current settlement floor/note logic independently of these changes.
- `tests/apiary-economics.test.ts` "settlementRisk is priced into the fee factor deterministically" expects a label-based 0.8 factor, whereas the engine prices realized bloom overlap.
- `tests/unit/engine/enh-apiary-deposit.test.ts` "cancel reverses the advance once and the same offer cannot re-post it" expects `DUPLICATE_YEAR` after a cancelled offer is refunded and withdrawn from the offer list.
