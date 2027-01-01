# Stages — gate classification matrix

## Scope

Cross-stage view of the seven readiness gates for the `mineral-mix` / `sheep-mineral` entity, re-derived from the current source on 2026-12-29. Runtime behaviour was not re-probed.

## Gate definitions (from §3 of the prompt)

- **Exposed** — both mineral products are purchasable with complete schemas and distinct ids.
- **Reachable** — cash and a herd make each product available through the public surface.
- **Executed** — purchase posts one expense and feeds one real lot with a unique id.
- **Effective** — `assessCopperPoisoning` derives toxicity from species and copper dose, and the published withdrawal blocks a sale.
- **Observable and recoverable** — copper level, withdrawal days and next enabling tool are disclosed; a misuse rejects or causes a priced consequence.
- **Settled and durable** — dose, health effect and withdrawal persist through the tick and year boundary and reconcile with NAV.
- **Repeatable and economical** — switching to the species-correct mineral has a real recovery path without a second toxicity charge.

## Matrix

| Gate | Stage | Source status | Evidence | Runtime |
|---|---|---|---|---|
| Exposed | 1. Catalog identity | met | `feed.json:69,85`; `livestock-ration.ts#FEED_COMPOSITION_CATALOG` (330); closure at `registry.ts:449` | not re-probed |
| Reachable | 1–2. Catalog + purchase | met | `order_input` at `inputs.ts:158`; `coop_standard` feed; cash check `input-market.ts:839`; `buy_livestock` sheep | not re-probed |
| Executed | 2. Purchase | met (with MIN-04) | `placeInputOrder` 595; delivery 1041; `L-PO-######`; `mineralsFollowup` 692 consumes the lot; **no feed expense** | not re-probed |
| Effective | 3–4. Species gate + toxicity | met | `assessCopperPoisoning` 558; `saleGateForHerd` 1743; `livestockSaleGate` 494; 28-day withdrawal 95 | not re-probed |
| Observable and recoverable | 4–5. Withdrawal + recovery | met, with MIN-01/MIN-05 | `observe-alerts.ts:5332-5370`; `COPPER_RISK` alert `observe.ts:4990`; `assess_copper_risk`; MIN-05 generic enabling tool | not re-probed |
| Settled and durable | 4–6. Night + NAV | partial, MIN-02 | `livestock-tick.ts:1968`; `scoring.ts:1141`/`892`; value drops but no write-off | not re-probed |
| Repeatable and economical | 6. Repeatability | **not met** at source level, MIN-01 | `mineralsFollowup` does not check or write `copperDoseStamps`; Night/`feed` do | not re-probed |

## Stage documents

- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-purchase.md](stage-2-purchase.md)
- [stage-3-species-gate.md](stage-3-species-gate.md)
- [stage-4-toxicity-withdrawal.md](stage-4-toxicity-withdrawal.md)
- [stage-5-recovery.md](stage-5-recovery.md)
- [stage-6-profit-repeatability.md](stage-6-profit-repeatability.md)

## Bottom line

All four "core consequence" gates (exposed, reachable, effective, observable) are source-complete. The **repeatable** gate is not met at source level because the `minerals` action can re-apply the same-day dose (MIN-01). The **durable/NAV** gate is partially met because the value drop lacks the ledger write-off (MIN-02). Overall verdict: **Not verifiable** until an authorised fixed-seed probe.

## Status after implementation (2027-01-01)

All five findings were implemented and verified (see `findings-and-fixes.md`,
"Implementation status"). The **repeatable** gate (MIN-01), the **durable/NAV**
write-off (MIN-02), the catalog-owned composition (MIN-03), the feed expense
(MIN-04) and the withdrawal enabling tool (MIN-05) are now enforced and pinned
by `tests/unit/entity-readiness/input-mineral-mix-species-safety.test.ts`.
