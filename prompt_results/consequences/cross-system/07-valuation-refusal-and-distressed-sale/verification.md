# Verification

Source-derived verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No tests, lint, typecheck, `lat check`, full checks or live providers were run. No
fixed-seed public-dispatcher probe was authorized, so no runtime probe was executed.

## Non-reprobe statement and run identity

- **Runtime probe: not performed (not authorized).** No `invokeTool` dispatch, no CLI
  session, no snapshot/mutation re-run, no code was executed. Every behavioural claim in
  this report is `source-verified` or `committed-artifact`.
- Recorded run identity defaults used for all source-derived bounds: seed `1` (repeat `2`,
  `3`), ruleset label `standard`, opening scenario `baseline`, observability `full`,
  livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
  `pragmatist`, horizon 365 days (730 days for year-boundary/carryover claims).
- `RulesetId` in the current tree is `'realism_v1'` only
  (`src/farmbench/engine/state/advanced-systems-state.ts`), while `results.ts` accepts
  `'standard' | 'realism_v1'`. I record this as a vocabulary gap, not a probed run.

## Source anchor resolution

91 cited source anchors were checked for presence in the current tree: **91 checked, 0
missing**. All paths are relative to the workspace root and all symbols are exported from
the cited file (verified with `rg`). The prior report's anchor citations are preserved and
re-checked; the list below adds the symbols inspected for this audit.

Key anchors:

- Elevator / ticket: `src/farmbench/engine/elevator.ts#buildSettlementTicket`,
  `#assertLotSaleable`, `#elevatorSettlementTicketId`, `#persistElevatorSettlement`,
  `#elevatorMoistureDisposition`, `#binGradeAfterMixing`,
  `#unifiedElevatorQueueBu`, `#applyReputationTermsToSettlement`,
  `#elevatorSettlementWithReputation`, `#ELEVATOR_HANDLING_CENTS_PER_BU`.
- Valuation: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `#gradeDiscountFromPriceCents`, `#qualityAdjustedPriceCents`, `#contractSaleRefusal`,
  `#NO_CONTRACT_CODE`, `#unsellableCropRefusal`, `#UNSELLABLE_CROP_CODE`,
  `#bushelOnlyLotBlock`, `#NON_BUSHEL_LOT_CODE`, `#withPersistedRefusalReason`;
  `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`,
  `#DEFAULT_GRADE_DISCOUNT`; `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`,
  `#failedLotPriceCents`, `#clampSpecialtyDiscountCents`, `#contractSettlementCents`.
- Buyer standing: `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`,
  `#getBuyerStanding`, `#recordBuyerSale`, `#REGULATOR_COMPLIANCE_WEIGHT`;
  `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`;
  `src/farmbench/engine/market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU`,
  `#applyDeliveryWindowMisses`.
- Livestock / processing: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`,
  `#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`, `#livestockSaleEnablingTool`,
  `#postEvasionFine`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`,
  `#beefCarcassGrade`, `#processorCapacityGate`, `#processorSlotLedgerKey`, `#auctionSale`,
  `#auctionFeeSchedule`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- Food safety / liens / custom work / machinery: `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`,
  `#sharedOutletLotBlock`, `#lotConsumptionBlock`, `#herdWithdrawalActive`, `#traceabilityComplete`,
  `#apiarySaleBlocked`, `#UNSOUND_LOT_GRADES`; `src/farmbench/engine/lender.ts#fishLienSaleGuard`,
  `#lienSaleGuard`, `#borrowingBaseCents`, `#eligibleCollateralCents`, `#recordLienRelease`;
  `src/farmbench/engine/finance.ts#recordCustomWorkSale`, `#customWorkCompletionKey`,
  `#isCustomWorkSettled`; `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence`;
  `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`;
  `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`.
- Settlement / invariants / observation: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`,
  `#bankruptcyReason`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`;
  `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`,
  `#readLedgerRows`; `src/farmbench/engine/observe.ts#buildObservation`;
  `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`.
- Registry / validation: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`,
  `#providerVisibleTools`, `#availableToolsForState`;
  `src/farmbench/runner/tool-validation.ts#validateToolArgs`,
  `#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`;
  `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`;
  `src/farmbench/runner/dispatcher.ts#invokeTool`;
  `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `#canonicalToolCode`.

## Zero-caller / advisory-only anchors (explicit)

| Symbol | Occurrences in `src/farmbench` | Live caller? |
|---|---|---|
| `market-sale-paths.ts#withPersistedRefusalReason` | 1 (its own declaration) | No — the crop refusal is never persisted (F3) |
| `market-sale-paths.ts#contractSaleRefusal` | 1 (its own declaration) | No — the live no-contract refusal is `contractSaleMode` inside `settledLotPriceCents` |
| `elevator.ts#applyReputationTermsToSettlement` | 4 (declaration, doc comment, and the advisory `elevatorSettlementWithReputation`) | No live sale caller; live terms are `settledLotPriceCents` |
| `elevator.ts#elevatorSettlementWithReputation` | 2 (declaration + its internal call) | No live sale caller (advisory calculator) |
| `elevator.ts#elevatorSettlementTicketId` etc. | multiple | Yes |

`applyReputationTermsToSettlement` is explicitly documented as "ADVISORY ticket calculator —
NOT the live sale-settlement authority"; the live path applies
`reputationPriceMultiplier` once inside `settledLotPriceCents` (and `settle_elevator`
comments confirm it does not call the helper again).

## Emitted refusal-code registration audit

`tools/tool-codes.ts` contains the taxonomy; `dispatcher.ts` rejects an unregistered
handler code (`!isKnownToolCode(result.code)` -> `HARNESS_ERROR`). The following codes are
emitted by live handlers but are **absent** from `TOOL_RESULT_CODE_LITERALS`,
`DOMAIN_REJECTION_CODES` and `core/errors.ts#ERROR_CODES`:

- `NO_CONTRACT` (from `market-sale-paths.ts`, returned by sale handlers)
- `UNSELLABLE_CROP` (same)
- `CROP_QUALITY_REFUSED` (same)
- `RESIDUE_HOLD_ACTIVE` (from `food-safety.ts#lotConsumptionBlock` /
  `lotGradeHoldQuarantineBlock`, returned by the sale handlers)
- `LOT_QUARANTINED`, `FEED_SAFETY_HOLD` (from `livestock-sale-gate.ts#lotFoodSafetyBlock`,
  returned by livestock handlers)
- `CONTROL_ZONE_BLOCK` (from `livestock-sale-gate.ts#livestockSaleGate`, returned via
  `gate.code`)
- `LOT_NOT_REFUSED`, `LOT_NOT_CONTAMINATED` (from `food-safety.ts#disposeRefusedLot` /
  `#disposeContaminatedEggs`, returned by disposal handlers)

Also latent/unwired: `PROCESSOR_CAPACITY_OVERFLOW` (engine return value, no tool returns
it). The static `tests/unit/tools/result-code-inventory.test.ts` scanner only sees literal
`code:` values and cannot see `settledPricing.refusal.code` / `lotHoldBlock.code` /
`gate.code`, which is why the gap is not caught.

## Replay and once-only assertions (source-derived)

- **Elevator ticket:** `elevatorSettlementTicketId` uses lotId+year+day+workOrderId (plus
  quantity and same-day index for partials); `persistElevatorSettlement` skips an existing
  ticketId; `settle_elevator` checks `ALREADY_SETTLED` before lot lookup; state invariant
  `assertElevatorSettlements` rejects duplicate ticket ids. **Pass.**
- **Machine auction:** `AUCTION_CLOSED` for sold/withdrawn; `NEEDS_RELIST` for
  not_sold; failed fee is posted once at settlement. **Pass.**
- **Custom work:** `customWorkCompletionKey`/`isCustomWorkSettled` exist and the
  market custom-job path calls `recordCustomWorkSale`; the `record_ancillary_income`
  handler accepts a same-day repeat of the same evidence and posts without a once-key
  (F4). **Partial.**
- **Livestock auction/processing:** no state-derived replay id; head is genuinely removed
  again (not double-paid head) but a repeated call is accepted (F6). **Partial.**
- **Disposal/fines:** once keys (`refused-lot-disposal:<lotId>`,
  `contaminated-egg-disposal:<lotId>`, `settlement:livestock-evasion-fine:<movementId>`)
  are used. **Pass.**

## Year-boundary assertions (source-derived)

- `clock.ts#advancePhase` rolls `yearIndex + 1`, `day = 1`, `phase = 'morning'`; it does
  not touch `inventory`, `livestock`, `marketSalePaths`, `programsState`, `reputation`,
  `elevator.settlements`, `scheduled`, or `ledger`.
- No writer clears `grade`, `quarantined`, `lotHoldUntilTick`, `refusalReason`,
  `blacklistedBuyers`, `counterpartyStanding`, lien markers or receivables on rollover
  (searched all `src/farmbench`).
- `settledLotPriceCents`, `buyerStandingBlock`, `livestockSaleGate`, and
  `forcedLiquidationNav` are pure readers of persisted state, so they return the same
  grade/hold/standing truth in the new year.
- `writeSnapshotImpl` stores canonical JSON + SHA-256 hash; `readLedgerRows` verifies per
  row digests; `assertStateInvariants` validates cash = ledger cash and elevator tickets.

## Source-derived numeric bounds (for repeatability)

| Constant / formula | Value | Source |
|---|---|---|
| `GRADE_DISCOUNTS` (selected) | prime 0, choice .02, select .10, standard .28, sample .15, feed .12, processing .60, cull .65, heat_damaged .30, sprout_damaged .25 | `grade-discounts.ts` |
| `DEFAULT_GRADE_DISCOUNT` | 0.05 | `grade-discounts.ts` |
| `ELEVATOR_HANDLING_CENTS_PER_BU` | 3 | `elevator.ts` |
| `ELEVATOR_UNLOADING_RATE_BU_PER_HOUR` / hours | 500 / 10 | `elevator.ts` |
| `TRUCK_QUEUE_IDLE_CENTS_PER_HOUR` | 4,500 | `elevator.ts` |
| Corn drying gate / severe gate | 15% / 22% | `catalog/data/grain-handling` |
| Corn drying fee / shrink | 4–8 c/bu/point / 1.3–1.4% point | same |
| `DELIVERY_MISS_PENALTY_CENTS_PER_BU` | 8 | `market-system.ts` |
| `deliveryWindowStandingDelta` | −5..−15 (0 late = +2) | `direct-channels.ts` |
| `REGULATOR_COMPLIANCE_WEIGHT` | 0.25 | `buyer-standing.ts` |
| `reputationPriceMultiplier` | 0.95..1.05 (neutral 50 = 1.0) | `reputation.ts` |
| `RESIDUE_TEST_FINE_CENTS` / fee | 30,000 / 1,500 | `food-safety.ts` |
| `LOT_DISPOSAL_COST_CENTS` / per unit / cap | 2,500 / 5 / 50,000 | `food-safety.ts` |
| `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` | 25,000 | `livestock-sale-gate.ts` |
| `FORCED_LIQUIDATION_HAIRCUTS` | inventory .85, machinery .75, structures .50, land .90, livestock/apiary .85, growing/perennial .85 | `scoring.ts` |
| `AUCTION_COMMISSION_RATE` / transport / noise | 0.03 / 15,000¢ / ±10% | `machinery.ts` |
| `AUCTION_RELIST_COST_CENTS` (failed fee) | 7,500 | `machinery.ts` |
| `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` / failed lot | 40 / 40 | `specialty-contracts.ts` |
| `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` / share | 500 / 0.6 | `livestock-processing.ts` |
| `PROCESSOR_LATE_SALE_DISCOUNT_SHARE` | 0.05 | `livestock-processing.ts` |
| `AUCTION_BASE_COMMISSION_BPS` / yardage | 200 / 150¢ per head | `livestock-processing.ts` |

## Method log (commands, read-only)

- `rg` / `rg --files` to locate and count symbols and callers.
- `sed -n` to read exact source regions for every cited symbol.
- No writes outside
  `prompt_results/consequences/cross-system/07-valuation-refusal-and-distressed-sale/`.
- No tests, lint, typecheck, `lat check`, full checks or providers were run.

## Lat.md documentation vs current source (notes)

- `lat.md/error-model.md` states the intended contract: engine-emitted refusals must be
  registered in both the accepted union and the domain-rejection set so they stay domain
  rejections instead of degrading into `HARNESS_ERROR`. F1 is a direct violation of that
  documented contract.
- `lat.md/finance.md` says `customWorkCompletionKey`/`isCustomWorkSettled` settle custom
  work once and `applyReputationTermsToSettlement` applies reputation once per ticket.
  Current source: the live sale path now applies `reputationPriceMultiplier` inside
  `settledLotPriceCents` (the old helper is advisory-only), and same-day custom-work
  replays still pay again (F4).
- `lat.md/scoring.md` names the live standing consumers as spot, direct, elevator,
  forward, auction, custom-hire, co-op and finished-good outlets; `settle_specialty_contract`
  is not in that list and indeed lacks the standing gate (F2).
- `lat.md/marketing-channels.md` confirms the published corn drying gates (15%/22%),
  `gradeDiscountFromPriceCents` as the live grade haircut, and the 5% fallback for
  `_downgraded` labels.

## Gate verdict summary

| Gate | Verdict |
|---|---|
| 1 Triggerable and reachable | Pass (forced-liquidation execution caveat) |
| 2 Immediate and stateful | Pass |
| 3 Progressive and bounded | Pass (distressed-sale caveat) |
| 4 Propagating | Partially functional |
| 5 Persistent | Pass |
| 6 Observable and actionable | Partially functional |
| 7 Recoverable at real cost | Pass |
| 8 Valued and refused correctly | Not functional (F1/F2/F3) |
| 9 Settled and durable | Partially functional (F4/F6) |
| 10 Repeatable and economical | Not verifiable (no probe) |

Overall: **Partially functional**; technical support **partially functional**; economic
result **not verifiable** (not re-probed).
