# Milk-component and SCC farmer — agent readiness audit (v6)

**Persona:** milk-quality specialist. Edge is components, SCC gates and cold-chain discipline.
**Assigned prompt:** `prompts/scenario-prompts/71-milk-component-scc-farmer.md`

**Verdict: Partially functional.**
- Technical support: lactation, component pricing, SCC discount, tank physics and the sale gate are wired. Two authorities still disagree on milk temperature (collect uses the bound herd's tank, sale uses the head-weighted average), and the bulk-tank capacity check is a soft tool-side gate with an off-by-one and no invariant.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `livestockToolEntries`, `animalCareToolEntries`, `herdHealthToolEntries`, `sellLivestockProduct` → `dairy-operations.ts` → Night tank/mastitis pass → observation/sale gate → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Lactation | fully functional | [stage-2-lactation.md](stage-2-lactation.md) |
| 3 | Components | fully functional | [stage-3-components.md](stage-3-components.md) |
| 4 | SCC | fully functional | [stage-4-scc.md](stage-4-scc.md) |
| 5 | Cold chain | partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 | Sale | partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| MC-01b | Medium | Collect gates the bound herd's `tankTempC` while sale gates the head-weighted tank average, so the two authorities can disagree with multiple dairy herds | `src/farmbench/tools/livestock/registry-livestock.ts` collect gate vs `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` via `#bulkTankObservation` |
| MC-02b | Medium | Bulk-tank capacity is a soft tool-side gate with an off-by-one (`usedL > milkCapacityL`) and no invariant bounding occupancy | `src/farmbench/tools/livestock/registry-livestock.ts:1552-1572`, `src/farmbench/engine/dairy-operations.ts#bulkTankOccupancyLitres` |

Resolved / not reproduced: MC-01 (the sale path no longer clamps `milkTankTempC`; `headWeightedTankTempC` is live through `bulkTankObservation`) and MC-02 (`skillFactor` from `workerSkillFactor(state, boundMilker)` reaches `milkComponentPricing`, clamped 0.5..1.25). See [verification.md](verification.md).
