# Stage 11 — Failure modes

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

The named failures are real and consequential: a cash mint from donation, a double-sale of the same lot, an unsafe or untraceable lot accepted, a replayed standing gain and a capacity breach. Each guard path must fail safely — no cash, no duplicated inventory, no silently reset standing — with an actionable recovery path or a clean hard stop.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified — FB-M2, FB-M3 |
| Effective | Partial | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Partial | source-verified — FB-M3 |
| Repeatable and economical | Partial | source-verified — FB-M3 |

## End-to-end trace

- **Public tool/action and schema.** `donate` failure return codes: `UNKNOWN_NEIGHBOUR`, `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `INTAKE_CAPACITY_EXCEEDED`, `DUPLICATE_DONATION`, `UNSOUND_LOT`, `TRACEABILITY_INCOMPLETE`, `RESIDUE_HOLD_ACTIVE`, `INSUFFICIENT_FUNDS`. All return unchanged `state`.
- **Registration and availability predicate.** Single order-87 community entry, phase `M/A/E`.
- **Handler.** Guard order in `#donate`: neighbour → product/qty → lot/qty → preconditions (kind, town distance, authority, phase, replay) → refused-lot disposal → capacity → safety → mutation → `commitDonation` (1400–1508). Cash branch: amount validation → funds → preconditions → capacity → `applyCashLedger` → `commitDonation` (1526–1590).
- **Engine mutation.** Only after all guards pass. `commitDonation` writes standing + receipt in one state transition; rejection paths do not call it.
- **Scheduler/Night caller.** Night resets capacity only; it never clears standing or receipts.
- **Persisted state and invariants.** `assertFoodBankIntake` rejects duplicate transfer ids, negative/too-large receipts and >10,000 rows (100–124, 92). `assertStateInvariants` runs at dispatcher/tick boundaries.
- **Observation/alert.** Every refusal carries a specific code and usually an `enablingTool`; `end_day`/`sample_lot`/`record_chain_audit`/`delegate_work_order` are the recovery paths.
- **Ledger/NAV settlement.** No cash on product refusal; no standing on refusal; `buildSettlementTicket` absent.
- **Exact source symbols.** `tools/registry/community.ts#donationPreconditions`, `#commitDonation`, `#donate`; `engine/community.ts#deriveDonationTransferId`; `engine/food-safety.ts#lotConsumptionBlock`; `invariants-community.ts#assertFoodBankIntake`.

## Evidence matrix

| Failure | Guard | Class | Result |
|---|---|---|---|
| Cash mint from product donation | no ledger call in product branch; `applyCashLedger` only in cash branch with balanced posting | source-verified | Fails safely |
| Double-sale of same lot | quantity debited; later sale sees reduced lot; reservations not checked on donate | source-verified | Fails safely for post-donation sale; **FB-M2** for pre-committed lot |
| Unsafe/untraceable lot accepted | `lotConsumptionBlock`/`neighbourSaleBlock` with non-destructive codes | source-verified | Fails safely |
| Replayed standing gain | `deriveDonationTransferId` + `DUPLICATE_DONATION` | source-verified | Fails safely |
| Capacity breach | `remainingUnits` checks + phase gate + `end_day` enabling tool | source-verified | Fails safely |
| Receipt-volume crash | unbounded append vs 10,000-row hard invariant | source-derived arithmetic | **FB-M3** not fail-safe |

## Findings

FB-M2 (High), FB-M3 (Critical), FB-M1 (High) — see [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Partially functional.** Five named guard paths fail safely; the receipt-volume path is an agent-reachable harness crash. Runtime not re-probed.
