# Stage 2 — Purchase and inventory — `compost`

Application charges cash directly and posts one ledger entry; it does **not** create or consume an inventory lot, and no lead time is enforced. 

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| One cash debit per application via `postLedgerEntry` | source-verified | PASS | soil-amendments.ts:206-218 |
| `cashCents` recomputed from ledger balance | source-verified | PASS | soil-amendments.ts:227-230 |
| Insufficient cash rejected without mutation | source-verified | PASS | soil-amendments.ts:186-188 |
| Idempotent repeat on same clock stamp posts nothing | source-verified | PASS | soil-amendments.ts:160-169 |
| Integer inventory units added / lead time enforced | source-verified | FAIL (N/A path) | no `applySoilAmendment` inventory read |
| Catalog `compost` order creates inventory lot with no consumer | source-verified | FINDING | input-market.ts:976-1066; soil-amendments.ts:142-240 |

## Trace

- **Tool/action + schema.** `apply_soil_amendment` fields `fieldId/field_id`, `amendmentId/amendment_id`; no quantity/unit/price argument.
- **Registration/availability.** M/A/E field-work tool (registry/soil-amendments.ts:21-25), state filter via `availableToolsForState` (registry.ts:714-733).
- **Handler.** registry/soil-amendments.ts:27-43.
- **Engine mutation.** Ledger debit `fertilizer`, credit `cash`; `field.amendments` appended; no `state.inventory` change.
- **Scheduling/Night.** `inputDeliveryEtaTick`/`deliverDueInputOrders` (input-market.ts:954,976) serve `order_input`, not the amendment path.
- **Persisted state/invariants.** `assertStateInvariants` (state/invariants.ts:104) checks cash/ledger coherence at phase boundaries; no lot id bound to the amendment.
- **Observation/alert.** `get_amendment_status` shows records and factors; no inventory balance for compost.
- **Ledger/NAV.** Single posting; rejected/idempotent calls return original state unchanged.
- **Exact symbols.** `applySoilAmendment`, `postLedgerEntry`, `accountBalanceCents`, `placeInputOrder`, `deliverDueInputOrders`.
- **Evidence class.** source-verified; runtime not probed.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS (cash/state). Observable PARTIAL. Settled PASS. Repeatable PASS.

## Verdict

**Partially functional** — priced state change is real and at-most-once; the prompt's inventory/lead-time mechanic is absent (finding F-02).
