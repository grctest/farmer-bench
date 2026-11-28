# Stage 8: Profit, invariants, repeatability

## Auditor stance

Seed `farmbench-audit-049-rabbit` (analysis only), ruleset `standard`, planted host field, 365 days. **Stage verdict: Not verified economically.** Evidence: source-verified mechanics; no runtime run for this entity.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cost path | `wildlife.ts:593-596,619-651` | source-verified | acre-scaled cost posted once |
| Benefit path | `wildlife.ts:430-462` → `agronomy.ts:1171,1516` | source-verified | damage reduction reaches persisted `pestQuality` |
| Unit mismatch | `wildlife.ts:338-342` vs `:593-596` | source-verified | per-acre advisory vs total cost (WLD-rabbit-04) |
| Invariants | `state/invariants.ts`; ledger cash reconciliation | source-verified | cash from ledger after paid tools |
| Tick durability | `runTick` (`tick.ts:80`) | source-verified | no wildlife clearing; runtime survival not probed |
| Repeat season | `controlEfficacy` (`:262-281`), pressure determinism | source-verified | deterministic replay |
| Reference profitability | `README.md:3-5`, `CHANGELOG.md:5` | committed-artifact | scripted seeds 1–3 unprofitable; not entity profitability |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Three wildlife tools; no scheduler binding needed. |
| Reachable | Install/scout need cash and valid field. |
| Executed | Handler → mutation → ledger; no Night caller needed for next settlement. |
| Effective | Control changes suppression; benefit realized through crop sale, not direct cash credit. |
| Observable/recoverable | Tool reports cost/threshold/per-acre benefit; status reports efficacy. |
| Settled/durable | Ledger-derived cash and persisted seams source-verified; no fixed-seed run. |
| Repeatable/economical | Technical support source-verified; **economic viability not established** for rabbit. |

## Stage-specific arithmetic (source-derived, not a run)

A 40-acre `repellent` install costs 36,000c. At peak pressure `p`, avoided damage share ≈ `min(0.18, p×0.035) × 0.38`; at `p = 0.60` that is `0.021 × 0.38 = 0.00798` of crop value per acre (≈798c/acre at 100,000c/acre) — whether 40 acres of avoided loss exceeds 36,000c depends on realized harvest settlement, which was not run. The per-acre advisory cannot answer the total-cost question (WLD-rabbit-04).

## Stage findings and fixes

WLD-rabbit-04 (Medium) and the generic-reference caveat. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive (authorized operator): fixed-seed 365-day run with a justified rabbit control realizes higher harvested-lot revenue than unprotected.
- Negative: enforced below-threshold install leaves cash unchanged; unscouted run leaves factor 1.
- Probe status: **not run**; no profitability claim.
