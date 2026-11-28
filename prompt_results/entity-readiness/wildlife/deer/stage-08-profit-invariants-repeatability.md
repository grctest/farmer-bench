# Stage 8: Profit, invariants, repeatability

## Auditor stance

Seed `farmbench-audit-049-deer` (analysis only), ruleset `standard`, planted host field, 365-day horizon. **Stage verdict: Not verified economically.** Evidence: source-verified for mechanic presence; no runtime-probed or committed-artifact evidence of a fixed-seed season for this entity.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cost path | `wildlife.ts:593-596,619-651` | source-verified | acre-scaled cost posted once to `crop_protection`/`cash` |
| Benefit path | `wildlife.ts:430-462` → `agronomy.ts:1171,1516` | source-verified | damage reduction reaches persisted `pestQuality`, then yield/grade settlement |
| Per-acre/benefit mismatch | `wildlife.ts:338-342` vs `:593-596` | source-verified | advisory benefit is per-acre, cost is total (WLD-deer-04) |
| Invariants | `state/invariants.ts` (`assertStateInvariants`), ledger cash reconciliation | source-verified | cash derived from ledger after each paid tool; no wildlife-specific invariant |
| Tick durability | `runTick` (`tick.ts:80`) | source-verified | no wildlife-clearing code found; runtime survival not probed |
| Repeat season | `controlEfficacy` (`wildlife.ts:262-281`), pressure determinism (`:203-222`) | source-verified | expiry/season replay deterministic by construction |
| Reference profitability | `README.md:3-5`, `CHANGELOG.md:5` | committed-artifact | scripted reference seeds 1-3 are unprofitable; **generic reference is not entity profitability** |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Profit-relevant tools are the three wildlife entries; none is a work-order tool, so no scheduler binding is required. |
| Reachable | Install/scout need cash and a valid field; no certification gate. |
| Executed | Handler → engine mutation → ledger; no Night caller is needed for the control to affect the next agronomy settlement. |
| Effective | A control changes `wildlifeDamageRemainingForSpecies`; the change flows into `pestQuality` (a persisted field-quality input), so damage avoided is real but not directly credited as cash — it is realized through crop sale. |
| Observable/recoverable | Tool results report cost, threshold and per-acre benefit; status reports efficacy; no run-level profit readout per entity. |
| Settled/durable | Ledger-derived cash and persisted seams are source-verified; no fixed-seed run checked across tick/year boundary. |
| Repeatable/economical | Determinism follows from source; **technical support** is source-verified, **economic viability** is not established for deer. |

## Stage-specific arithmetic (source-derived, not a run)

A 40-acre `deer_fence` costs 208,000c. At peak pressure `p`, avoided damage share is `min(0.18, p × 0.045) × 0.78`; with `p = 0.60` that is `0.027 × 0.78 = 0.021` of crop value per acre (≈2,100c/acre at 100,000c/acre). Whether 40 acres × avoided loss exceeds 208,000c depends on realized yield/grade settlement, which was not run. The per-acre advisory (`netBenefitCentsPerAcre`) cannot by itself answer the total-cost question (WLD-deer-04).

## Stage findings and fixes

WLD-deer-04 (Medium) and the generic-reference caveat. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive (to be run by an authorized operator): fixed-seed 365-day run installs an economically justified deer control and realizes higher harvested-lot revenue than an unprotected control run.
- Negative: a below-threshold enforced install leaves cash unchanged; an unscouted control run leaves factor 1 and no deer-specific benefit.
- Probe status: **not run** (no authorization); no profitability claim is made.
