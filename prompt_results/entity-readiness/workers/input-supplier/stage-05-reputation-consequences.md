# Stage 5 — Reputation consequences

## Claim under audit

Do the reputation writers record the right key and does a later purchase read the updated standing exactly once per order?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#recordInputSupplierStanding:316-322` | source-verified | single writer to `COUNTERPARTY.inputSupplier` |
| `input-supplier-standing.ts#withSupplierSettlementStanding:24-51` | source-verified | marker `input_supplier_settled:<orderId>`; +2 if ≥50,000c else +1; called at `input-market.ts:915` |
| `input-market.ts:392-411` | source-verified | cancellation marker `input_supplier_cancelled:<orderId>`; −1 once |
| `input-market.ts:622-628` | source-verified | later purchase reads the stored score |
| `reputation.ts#recordCommunityReputation` / `#recordViolationReputation` / `#landlordReputationKey` | source-verified | write neighbour / regulator / landlord keys, not supplier |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Record | input purchase / cancel | live handlers | `adjustReputation` writes supplier record | settlement / cancel | `state.reputation`, `programsState.applications` markers | order data | cash unchanged by score | `input-supplier-standing.ts:24-51` | source-verified |
| Read-back | next input purchase | live tool | availability + price from stored score | purchase-time | score survives tick | quote in order data | adjusted cash | `input-market.ts:622-628,737` | source-verified |

Idempotency is marker-based in `programsState.applications`, which persists (`:45-48`). The global-key attribution gap (I-01) is the remaining defect.

## Verdict

**Partially functional (source)** — once-per-order write/read-back real; attribution missing. **I-01 (High)**. Runtime not re-probed.

## Regression scenarios

Positive: one order credits +1 and a re-delivery of the same order credits 0. Negative: a re-delivery credits twice; test must fail after fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
