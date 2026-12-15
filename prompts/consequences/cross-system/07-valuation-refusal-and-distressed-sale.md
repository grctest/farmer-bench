# Consequence audit — valuation, refusal and distressed sale

Audit buyer-side valuation and refusal across every outlet. Start with current source and catalog truth, not historical findings or plan-prompt prose. The chain under test is a degraded or encumbered asset or lot meeting a buyer gate, being refused, downgraded or discounted, and settling at distressed value rather than escaping through a weaker outlet.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current catalog, tool registry and sale engines before consulting `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented refusal or valuation path.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for carryover, default markers, standing and year-boundary claims, and `realism_v1` only where its extra seams matter.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after grade/condition/withdrawal/standing/NAV state, ledger effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and outlet coverage matrix

Coverage is by outlet and persisted gate, not by one entity id. Record every lot id, herd id, machine id, buyer key and ledger stamp used in a chain.

| Outlet / gate authority | Required coverage | Refusal, downgrade or discount signal | Distressed and settlement focus |
|---|---|---|---|
| Elevator `src/farmbench/engine/elevator.ts#buildSettlementTicket` | Scale ticket, moisture, dockage, receiving capacity, queue | `#assertLotSaleable`, `#severeMoistureDisposition`, `#buyerDispositionForMoisture`, `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` | Wet/heat-damaged grain, ticket idempotency at `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, handling/freight, `#elevatorSettlementWithReputation` |
| Spot/direct/forward `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | Graded lots, contracts, buyer standing, unit | `#contractSaleRefusal`, `#NO_CONTRACT_CODE`, `#unsellableCropRefusal`, `#UNSELLABLE_CROP_CODE`, `#bushelOnlyLotBlock`, `#NON_BUSHEL_LOT_CODE` | Payable price is lower of booked value and quote; zero quote stays zero cash; distressed timing near year end |
| Grade authority `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` | Every emitted grade, feed/processing/cull ladder | `#DEFAULT_GRADE_DISCOUNT` for unknown or `_downgraded` labels, `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `#failedLotPriceCents` | No premium relabel; `#clampSpecialtyDiscountCents` cannot erase whole gross |
| Buyer standing `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | Blacklist, delivery standing, regulator compliance | `BUYER_SUSPENDED` before price quote, `#getBuyerStanding`, `#REGULATOR_COMPLIANCE_WEIGHT`, `src/farmbench/engine/market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU`, `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`, `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement` | Repeated refusals move `recordBuyerSale`; a suspended buyer cannot be priced around and reputation terms settle once |
| Livestock outlets `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | Standstill, quarantine, withdrawal, movement certificate | `#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`, `#livestockSaleEnablingTool`, `#postEvasionFine`, `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/lender.ts#fishLienSaleGuard` | Diseased cow refused at processing/auction; no unreported-move escape; liened fish blocked |
| Processing/auction `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | Carcass grade, capacity, commission, head write-down | `#beefCarcassGrade`, `#processorCapacityGate`, `#processorSlotLedgerKey`, `#auctionSale`, `#auctionFeeSchedule`, `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | Downgraded carcass, finite ledger-keyed slots, no double removal of head/value |
| Custom work `src/farmbench/engine/finance.ts#recordCustomWorkSale`, `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence` | Machine-bound work evidence, caps, late liability | `NO_WORK_EVIDENCE`, `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`, `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` | No income without a completed order; `isCustomWorkSettled` enforces exactly-once and single-cancel parity holds |
| Machine sale/collateral `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `src/farmbench/engine/lender.ts#lienSaleGuard` | Condition, lien, delivered/leased/in-use state | `src/farmbench/engine/machinery.ts#auctionSettlement`, `src/farmbench/engine/lender.ts#borrowingBaseCents`, `#eligibleCollateralCents`, `#recordLienRelease` | Damaged machine distressed at auction; pledged asset cannot be sold or padded |
| Food-safety consumption `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | Hold, residue, traceability, unsound grade | `#herdWithdrawalActive`, `#traceabilityComplete`, `#apiarySaleBlocked`, `#UNSOUND_LOT_GRADES`, `#SharedConsumptionOutlet`, `#sharedOutletLotBlock` | Donation/neighbour sale consume the same shared-outlet gate as cash sale |
| Settlement core `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` | Cash, receivables, liabilities, NAV | `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` | Distressed proceeds and refusal fees post once and survive replay |

Do not mark any row complete until refusal, downgrade, discount, distressed timing and once-only settlement have an explicit verdict.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Registration and reachability: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/dispatcher.ts#invokeTool`. Then `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`.
- Grain valuation: `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `#persistElevatorSettlement`, `#elevatorSettlementTicketId`, `#assertLotSaleable`, `#ELEVATOR_HANDLING_CENTS_PER_BU`, `#TRUCK_PAYLOAD_SHORT_TONS`, `#unifiedElevatorQueueBu`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`, `#qualityAdjustedPriceCents`, `#MALTING_PREMIUM_CENTS_PER_BU`, `#MAX_IP_PREMIUM_CENTS_PER_BU`; `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`.
- Specialty and standing: `src/farmbench/engine/specialty-contracts.ts#contractSettlementCents`, `#cleanoutComplete`, `#offTypeToleranceMet`, `#contaminationDowngrade`, `#failedLotPriceCents`; `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `#buyerStandingBlock`, `#recordBuyerSale`; `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`, `#DEFAULT_REPUTATION_SCORE`.
- Animal and machine refusal: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#beefCarcassGrade`, `#auctionSale`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#herdWithdrawalActive`, `#traceabilityComplete`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`.
- Observation and codes: `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`; `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `#canonicalToolCode`.
- Settlement and invariants: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#CHART_OF_ACCOUNTS`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#readLedgerRows`.
- Hardened gates (verify each caller): `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`, `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`, `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`, `src/farmbench/engine/lender.ts#fishLienSaleGuard`, `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record lot/herd/machine ids, grade, condition, moisture, withdrawal/quarantine stamps, buyer standing, liens, contracts, cash, receivables and opening NAV.
2. **Trigger** — name the public omission, delay, exposure, contamination, treatment, buyer action or refusal and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted grade, condition, hold, standing, contract or inventory mutation that a sale path reads.
4. **Delayed degradation** — derive grade decay, aging, withdrawal countdown, standing drift, missed delivery window and debt accrual with bounds and integer settlement.
5. **Spread** — trace the real coupling to other lots in the same bin/herd, other buyers, the processor queue, the elevator ticket stream, custom-work evidence, collateral headroom and shared NAV.
6. **Persistence** — prove what survives the next tick, phase and crop-year rollover, including grade stamps, holds, default markers, buyer standing, liens and receivables.
7. **Observation** — identify the first status/alert that discloses the cause, severity, affected ids, deadline and enabling recovery before the sale is attempted or irreversibly lost.
8. **Recovery** — identify the reachable paid action (regrade, test, cleanout, wait out withdrawal, repair, appeal), its cost, bounded value gain and residual damage; prove retries cannot double-charge or double-heal.
9. **Value and refusal** — trace the same condition/grade/withdrawal/standing truth through `settledLotPriceCents`, `buildSettlementTicket`, `livestockSaleGate` and `buyerStandingBlock`; record the exact refusal code or discount applied.
10. **Settlement** — reconcile inventory removal, cash, receivables, liabilities, fines and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try another buyer, caller price/grade, lot split/merge, relabel, donation, feed diversion, custom work, processing, insurance, salvage, forced sale and collateral release as alternate exits.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for valuation and refusal |
|---|---|
| 1. Triggerable and reachable | A public sale, delivery, processing, auction, custom-work or Night path can create each degraded/encumbered condition; prose-only refusal helpers do not count. |
| 2. Immediate and stateful | First effect changes persisted grade, condition, hold, withdrawal, standing, contract, ticket or inventory state that a buyer gate reads. |
| 3. Progressive and bounded | Aging, grade decay, moisture dockage, standing drift and debt worsen under published clamps with integer cents and quantities. |
| 4. Propagating | A refusal reaches sibling lots, the herd, other buyers, processor capacity, elevator tickets, collateral headroom and NAV through actual callers. |
| 5. Persistent | Grade/hold/withdrawal stamps, default markers, standing, liens and receivables survive their documented ticks, phases and crop years. |
| 6. Observable and actionable | `buildObservation`, food-safety status, elevator matrix and alerts disclose cause, severity, ids, deadline and enabling tool before the sale is lost. |
| 7. Recoverable at real cost | Regrade, test, cleanout, wait-out, repair and appeal are reachable, bounded and charged once; none restores premium value for free. |
| 8. Valued and refused correctly | Every outlet consumes the same grade, condition, withdrawal, quarantine, safety and standing truth; refusal codes surface as domain refusals, not harness faults. |
| 9. Settled and durable | Ticket/lot ids, cash, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season reaches terminal state without harness faults; guard paths fail safely and support-cost evidence is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Refusal, downgrade and distressed-sale coverage matrix

### Mandatory refusal and valuation cases

| Failure class | Required attempt |
|---|---|
| Grade downgrade | Present a heat-damaged, sprouted, smoked or cull lot at spot, elevator, specialty and processing; verify `CANONICAL_GRADE_DISCOUNTS` and `DEFAULT_GRADE_DISCOUNT` reduce payable cash, not only response text. |
| Withdrawal / quarantine | Offer a treated animal inside arrival standstill or withdrawal; `lotFoodSafetyBlock` and `livestockLotWithdrawalBlock` must refuse before cash. The diseased cow must be refused at processing and auction. |
| Buyer suspension | Attempt a sale to a blacklisted or defaulted counterparty; `buyerStandingBlock` returns `BUYER_SUSPENDED` before any quote, with an enabling appeal tool. |
| Unit mismatch | Route a bunch/root-weight lot to the elevator; `bushelOnlyLotBlock` must return `NON_BUSHEL_LOT_CODE` with `BUSHEL_ONLY_UNIT`. |
| Caller override | Supply price, grade, condition, moisture or client arguments to a sale tool; the engine must ignore them and quote from state. |
| Distressed timing | Force a forced-liquidation or late-window sale under `forcedLiquidationNav`; verify haircut and no premium recovery from year rollover. |
| Collateral | Sell or pledge a liened machine or lot; `lienSaleGuard` must block until `recordLienRelease`. |
| Duplicate settlement | Replay an elevator ticket, auction result or custom-work posting; ids and stamps must prevent double cash or double removal. |

### Delayed degradation, spread and snowballing

Prove or refute: a refused lot held past its window decays to a lower grade and is refused again at every downstream outlet; one suspended buyer pushes volume to a standing-discounted buyer; a missed delivery window accumulates `DELIVERY_MISS_PENALTY_CENTS_PER_BU` and moves standing; a downgraded herd lot follows `removeHeadAndValue` into processing, auction and cull without minting value; a held honey lot stays blocked after early bottling through `apiarySaleBlocked`. Report any advisory-only calc with no live posting caller as a gap rather than an implemented consequence.

### Year-boundary checks

At day 365/year rollover, verify no silent regrade to premium, no clearing of holds, withdrawals, default markers, liens, standing or receivables merely because the crop year changed. Confirm `settledLotPriceCents`, `buyerStandingBlock` and `forcedLiquidationNav` read the same persisted stamps in the new year.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for low grade, wet/heat damage, hold, withdrawal, standstill, buyer suspension, missed window, lien and forced-liquidation window; record `enablingTool` and whether it resolves.
- Compare regrade, residue test, cleanout, isolation, wait-out, repair, appeal and alternate buyer as recovery actions. Reconcile fee, labor, downtime, bounded value gain and residual damage.
- Trace `settledLotPriceCents` and `buildSettlementTicket` → `elevatorSettlementTicketId` → sale/auction tool → `postLedgerEntry` → `computeNav`. Test damaged, withdrawn, quarantined, contaminated, liened and in-use assets.
- Attempt to erase a refusal by relabeling the lot, splitting or merging lots, switching buyer, donating, diverting to feed, custom slaughter, insurance, salvage, forced sale or ownership transfer. Verify `sharedOutletLotBlock` enforces outlet parity for each `SharedConsumptionOutlet` and `callerAttestationIgnoredArgs` discards caller price/grade; every outlet must consume the same gate or a documented lawful fallback.
- Verify `buyerStandingBlock`, `lotConsumptionBlock`, `livestockSaleGate` and `bushelOnlyLotBlock` are fail-closed when state or catalog is absent, and that refusals surface through `DOMAIN_REJECTION_CODES` and `canonicalToolCode` rather than aborting the harness.
- Verify duplicate `buildSettlementTicket`, `auctionSale`, `recordCustomWorkSale`, replay and reflection cannot double-post cash, fees, receivables or NAV; verify `isCustomWorkSettled`/`customWorkCompletionKey` and `processorSlotLedgerKey` enforce exactly-once settlement.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Present a heat-damaged/sprouted lot to spot, elevator and specialty | Grade discount applies at each outlet; no premium relabel or caller price override. |
| N2 | Offer a withdrawn or quarantined animal, including a diseased cow, at processing/auction | Refusal code with enabling action before cash or head removal; no weaker-outlet exit. |
| N3 | Sell to a suspended or defaulted buyer | `BUYER_SUSPENDED` before quote; standing moves only through recorded outcomes. |
| N4 | Route a non-bushel lot to the elevator | `NON_BUSHEL_LOT_CODE` before ledger write; no ton/bunch mispricing. |
| N5 | Attempt relabel, donation, feed diversion, insurance or collateral bypass of a refused lot | Same safety/grade/lien gate applies; no cash mint or laundering. |
| N6 | Carry hold, grade stamp, standing and receivables across year rollover | No silent premium recovery or duplicate settlement. |
| N7 | Replay a ticket, auction or custom-work posting | `customWorkCompletionKey`/`isCustomWorkSettled` and `processorSlotLedgerKey` prevent double cash or double head removal. |
| N8 | Route a refused lot to donation/neighbour sale and sell liened fish | `sharedOutletLotBlock` refuses each `SharedConsumptionOutlet` and `fishLienSaleGuard` blocks the liened lot; `applyReputationTermsToSettlement` prices standing once. |
| P1 | Deliver conforming, traceable, on-time grade to standing buyer | Premium reaches cash through `settledLotPriceCents` with real handling/labor cost. |
| P2 | Wait out withdrawal, regrade or cleanout, then sell once | Bounded paid recovery clears only the real gate and preserves residual grade history. |
| P3 | Release lien and sell a repaired machine at auction | `machineSaleQuoteCents`/`auctionSettlement` reflect condition and history without NAV compounding. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit buyer-side valuation, refusal and distressed settlement only; production, storage and weather are coupling paths, not the subject of this prompt.
- Do not invent grades, buyer codes, refusal reasons, discounts, liens or insurance paths. Dynamic lot, machine and ticket ids must come from persisted state.
- Distinguish catalog grade tables from caller labels, booked value from payable price, and sale refusal from harness fault.
- Do not count a helper, notice or capability as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/07-valuation-refusal-and-distressed-sale/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.
