# Mineral-and-copper-safety farmer — agent readiness audit (v6)

**Persona:** trace-mineral balancer. Edge is precision dosing with copper limits and withdrawal days.
**Assigned prompt:** `prompts/scenario-prompts/75-mineral-copper-safety-farmer.md`

**Verdict: Partially functional.**
- Technical support: deficiency flags, mineral dosing, hazard screening, copper poisoning and withdrawal are wired into the live tick and sale gate. Above 100 head the copper attribution is capped and the documented group withdrawal is not persisted as a group treatment.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `livestockToolEntries`, `manageLivestockFollowups`, `manageLivestock`, `w3ReadToolEntries`, `animalCareToolEntries` → `livestock-nutrition.ts` / `livestock-depth.ts` / `livestock-health.ts` → Night `advanceHerdForTick` → sale gate → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Balancing | fully functional | [stage-2-balancing.md](stage-2-balancing.md) |
| 3 | Deficiency evidence | fully functional | [stage-3-deficiency-evidence.md](stage-3-deficiency-evidence.md) |
| 4 | Copper assessment and consequence | partially functional | [stage-4-copper-assessment.md](stage-4-copper-assessment.md) |
| 5 | Withdrawal and sale gates | partially functional | [stage-5-withdrawal-and-sale-gates.md](stage-5-withdrawal-and-sale-gates.md) |
| 6 | Hazard and condition interplay | fully functional | [stage-6-hazard-condition.md](stage-6-hazard-condition.md) |
| 7 | Cost, profit and repeatability | not verifiable (economic) | [stage-7-cost-profit-repeatability.md](stage-7-cost-profit-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| MN-01 | Medium | Copper attribution above the 100-head cap yields different sale-gate outcomes by detail tier, and the documented group withdrawal is not backed by a persisted group treatment record when individuals exist | `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`, `#COPPER_DOSING_PER_HEAD_CAP`, `#copperAttributionDisclosure` |

Resolved / not reproduced: caller-forged deficiency flags (validated against a published set; `mineralStatus`/`mineralBalanceReport` derive from persisted flags) and the claim that hazard helpers have no live tick caller (`feedHazardTrigger` via `feedHazard`, `assessFeedHazard` and `feedHazardHealthFactor` are live). See [verification.md](verification.md).
