# Findings and fixes — valuation, refusal and distressed sale

## High

### 07-F1 — Processor capacity gate needs a bound persisted-slot enforcement path

Severity: High. Finding: `src/farmbench/engine/livestock-processing.ts#processorCapacityGate` and `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` are source-verified, but the Night and queue caller that blocks an over-capacity delivery against finite slots is only partially traced in this source-only pass, so a contended delivery could read as advisory rather than refused. Fix: bind the capacity check inside the delivery handler against a persisted slot ledger (booked versus capacity per processor and day) and return the domain refusal before `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`. Positive regression: book a full processor day, attempt one more delivery, assert the domain refusal before cash and head removal with the slot ledger unchanged. Negative regression: deliver inside capacity, assert acceptance settles, head and value are removed once, and cash and NAV post once.

## Medium

### 07-F2 — Reputation multiplier must apply exactly once per settlement

Severity: Medium. Finding: `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` feeds both `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` and `src/farmbench/engine/elevator.ts#elevatorSettlementWithReputation`; the single-application invariant is convention, not an asserted once-only check. Fix: compute the multiplier once per ticket in `src/farmbench/engine/elevator.ts#buildSettlementTicket` and pass it down, asserting no second application. Positive regression: settle an elevator ticket for a high-standing buyer, assert the ticket net equals quote times one multiplier plus handling. Negative regression: replay the ticket, assert identical net with no compounding and one ledger posting.

### 07-F3 — Custom-work completion needs an evidence-keyed idempotency marker

Severity: Medium. Finding: `src/farmbench/engine/finance.ts#recordCustomWorkSale` posts income and `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence` gates evidence, but duplicate completion hooks across replay need an explicit marker so a retried order cannot double-post. Fix: key the posting on the work-evidence id with a persisted completion marker checked before `src/farmbench/engine/ledger.ts#postLedgerEntry`. Positive regression: complete an evidenced order, assert one income posting. Negative regression: replay the completion, assert a no-op with unchanged cash and NAV.

## Low

### 07-F4 — Document the `_downgraded` fallback discount explicitly

Severity: Low. Finding: `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` appends `_downgraded`, which is not a published table entry, so pricing falls through to `src/farmbench/engine/market-sale-paths.ts#DEFAULT_GRADE_DISCOUNT`; the fallback is correct but implicit. Fix: document the fallback beside `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` and add a catalog comment. Positive regression: present a `_downgraded` label, assert the default discount applies. Negative regression: present a conforming grade, assert its table rate still applies.

## Verified as current (not findings)

Source-verified and not carried as defects: `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/elevator.ts#assertLotSaleable`, `src/farmbench/engine/elevator.ts#severeMoistureDisposition`, `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#contractSaleRefusal`, `src/farmbench/engine/market-sale-paths.ts#unsellableCropRefusal`, `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`, `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`, `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `src/farmbench/engine/buyer-standing.ts#recordBuyerSale`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/lender.ts#recordLienRelease`, `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `src/farmbench/engine/machinery.ts#auctionSettlement`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav`.

### 07-F5 — Elevator handling and freight disclosure should be explicit per ticket

Severity: Low. Finding: `src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU` and `src/farmbench/engine/elevator.ts#TRUCK_PAYLOAD_SHORT_TONS` price handling and freight inside the ticket, which is correct, but the per-ticket disclosure is implicit in the paths read. Fix: echo handling and freight cents per ticket beside `src/farmbench/engine/elevator.ts#buildSettlementTicket`. Positive regression: settle an elevator ticket, assert handling and freight shown and charged once. Negative regression: replay the ticket, assert identical disclosure with no second charge.
