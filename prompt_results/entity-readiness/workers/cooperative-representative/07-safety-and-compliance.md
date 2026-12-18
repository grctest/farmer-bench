# Stage 7 — Safety and compliance analogue: delivery and food-safety gates

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify contracted deliveries respect grade, moisture and residue gates the same as any other outlet; a quality failure produces a real dock or refusal, not a log line; delivery obligations and traceability persist and are observable; a rejected lot does not become cash.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (safety) | source-verified |
| Effective | Pass (safety) | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified (COOP-M7) |

## End-to-end trace

- **Public tool/action and schema.** `deliver_to_coop` (`M/A/E`); enabling tools echoed on refusal (`manage_storage action:dry_batch`, `record_chain_audit`, `dispose_expired_finished_good`, `pay_off_lien` only if wired — currently absent).
- **Registration and availability predicate.** `communityToolEntries` order 84.5; no hidden prerequisite.
- **Handler gates in order** (`community.ts#deliver_to_coop`): `#neighbourSaleBlock(state, lot.productId, lot, context.seed)` → shared outlet block (hold/residue/traceability/soundness via `food-safety.ts#sharedOutletLotBlock`/`#lotConsumptionBlock`, incl. `refusalReason` for severe moisture/DON/bruise), graded lot sale gate, finished-good gate; severe-moisture gate against `handlingProfile.elevator_severe_moisture_pct` → `ELEVATOR_REJECTED`; buyer standing suspension; capacity. `sellSpotLot` independently enforces graded/withdrawal/reserved-lot gates and resolves the authoritative quote.
- **Engine mutation.** On conforming lots only: `elevatorScaleShrink`/`elevatorDryingFeeCents` from the same grain-handling profile, `buildSettlementTicket` line items, `sellSpotLot` with `paidQuantity = conformingBushels`; patronage on `conformingBushels`. Rejections return unchanged state.
- **Scheduler/Night caller.** `applyDeliveryWindowMisses` handles an unfulfilled delivery booking; `gradedLotSettlementBlock` etc. are synchronous gate helpers.
- **Persisted state and invariants.** Lot state (`moisturePct`, grade, refusalReason, hold/until ticks), `chainAuditReport.traceable`, notices; invariant hub rejects unbalanced ledger and state alias references.
- **Observation/alert.** Refusal codes are specific (`ELEVATOR_REJECTED`, `TRACEABILITY_INCOMPLETE`, `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`, `EXPIRED_PRODUCT`, `CROP_QUALITY_REFUSED`) with `enablingTool`; `get_work_orders`/`manage_storage` provide recovery.
- **Ledger/NAV settlement.** Rejected lot posts nothing; conforming lot posts graded price (not a caller label), shrink/drying dockage and patronage.
- **Exact source symbols.** `community.ts#neighbourSaleBlock`, `#deliver_to_coop`; `food-safety.ts#sharedOutletLotBlock`, `#lotConsumptionBlock`; `elevator.ts#buildSettlementTicket`, `#elevatorScaleShrink`, `#elevatorDryingFeeCents`; `markets.ts#sellSpotLot`, `#spotQuoteForLot`; `value-added-processing.ts#gradedLotSaleGate`, `#finishedGoodSaleGate`; `lender.ts#lienSaleStatusForLot` (not called here).

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Grade/residue/moisture gates same as other outlets | source-verified | `#neighbourSaleBlock` + `#sellSpotLot` shared gates | Confirmed |
| Quality failure produces real dock/refusal | source-verified | `ELEVATOR_REJECTED`, `CROP_QUALITY_REFUSED`, shrink/drying fees, no posting on refusal | Confirmed |
| Obligations/traceability persist & observable | source-verified | `chainAuditReport`, notices, scheduled delivery bookings | Confirmed |
| Rejected lot does not become cash | source-verified | early return before `sellSpotLot`; dispatcher non-destructive rejection | Confirmed |
| Lien-aware gate parity | source-verified | `#lienSaleStatusForLot` absent from `deliver_to_coop` | Refuted (COOP-M7) |

## Findings

- COOP-M7 (Medium) — co-op delivery skips the lien-aware sale gate used by other outlets (compliance/encumbrance parity gap).
- COOP-M6 (Medium) — delivery slot/crop list not enforced (a non-contracted bushel lot can pass safety and settle).

## Verdict

**Partially functional.** Food-safety and quality parity is real and consequential; lien/crop parity is not.
