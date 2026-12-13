# Gate 5 — Persistent

**Verdict: pass (source-verified).**

| State | Carrier | Boundary behaviour | Source |
|---|---|---|---|
| Dog health / head | `HerdState.healthPct/head` | no year reset | `livestock-tick.ts#finalizeHerdTick` |
| Care ages | `care.last*` + `yearIndex` | absolute ordinal | `care.ts#clockOrdinal`, `#careStatus` |
| Walk stamps | `speciesDetail.lastGuardianWalk*`, `predation.guardianWalk*` | absolute year/day; freshness decays over 30 days | `species-husbandry.ts#guardianWalkReduction` |
| Yard siting | `HerdState.yardSiting` | persists until repair/water rewrites it | `species-husbandry.ts` |
| Guardian assignments | `predation.guardianHerdIds` | persists; dead ids are not pruned | `predation.ts#assignGuardian` |
| Predation history | `predation.events/controls/bedding/pestCount` | capped 24 / 8 | `predation.ts` |
| Mortality debt | `tickMortalityDebt` | fractional carry | `livestock-tick-helpers.ts#settleMortality` |
| Liabilities | ledger losses account + notices | persists; no year reset | `wellbeing-system.ts#postGuardianDogLiability` |

Laundering: replacing a dog with a new purchase starts a new `HerdState` with its own yard/walk record, but the old dog's assignment ids remain on the protected herd until pruned, so a replacement does not automatically restore protection (correct fail-closed direction) and cannot erase a posted liability (the ledger is append-only). Evidence class: source-verified; no runtime probe.
