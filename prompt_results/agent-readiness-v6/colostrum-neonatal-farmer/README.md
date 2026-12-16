# Colostrum and neonatal farmer — agent readiness audit (v6)

**Persona:** newborn specialist. Edge is the first hours: colostrum in the window, mineral correction, copper safety.
**Assigned prompt:** `prompts/scenario-prompts/67-colostrum-neonatal-farmer.md`

**Verdict: Partially functional.**
- Technical support: colostrum status/feeding and its mortality inputs are live; minerals and copper poisoning mutate herd health and withdrawal. But colostrum has no cash or lot trace, and copper attribution above 100 head is capped with no persisted group treatment.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail defaults to `individual` (`resolveLivestockDetail`). No runtime probe authorized.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `livestockToolEntries`, `foundationToolEntries`, `manageLivestockFollowups`, `manageLivestockHusbandry` → `livestock-nutrition.ts`, `livestock-breeding.ts`, `livestock-husbandry.ts` → Night `advanceHerdForTick`/`advanceHerdGestation` → sale gate/withdrawal → ledger/NAV/invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Colostrum | partially functional | [stage-2-colostrum.md](stage-2-colostrum.md) |
| 3 | Minerals | fully functional | [stage-3-minerals.md](stage-3-minerals.md) |
| 4 | Copper safety | partially functional | [stage-4-copper-safety.md](stage-4-copper-safety.md) |
| 5 | Dystocia | fully functional | [stage-5-dystocia.md](stage-5-dystocia.md) |
| 6 | Survival accounting | partially functional | [stage-6-survival-accounting.md](stage-6-survival-accounting.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| CN-D | Medium | Colostrum feeding mutates reserve/fed/missed counters but posts no ledger entry and consumes no replacer lot, so the survival intervention has no cash trace | `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` |
| MN-01 | Medium | Copper attribution above the 100-head cap yields tier-dependent sale-gate outcomes and the documented group withdrawal is not backed by persisted state (no group treatment record with individuals) | `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`, `#COPPER_DOSING_PER_HEAD_CAP` |

Resolved / not reproduced: CN-A (`COLOSTRUM_WINDOW_DAYS = 2`, `resetColostrumForYear`), CN-B (`mineralStatus` state-derived and published by `herdStatus`), CN-C (`assessCopperRisk` and 28-day withdrawal live), CN-E (dystocia risk published on the dam side), CN-F (weaned head feeds sale/NAV). See [verification.md](verification.md).
