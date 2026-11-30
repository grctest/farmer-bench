# Gate 2 — Immediate and stateful

The first material effect of every pond omission changes persisted pond, ration, water, notice, inventory, or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Skipped care, `ration: over/under`, out-of-season or over-cap stocking, curtailed water | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Overstock, out-of-season, already-stocked, and insufficient-funds refused with codes | `src/farmbench/engine/animal-enterprises.ts#stockFishPond`; `src/farmbench/engine/animal-enterprises.ts#pondActionInSeason` |
| Handler | `POND_LIMIT_REACHED`, cap, season, and integer checks before any mutation | `src/farmbench/engine/animal-enterprises.ts#buildFishPond` |
| Engine mutation | Same-day care refused `ALREADY_CARED`; aeration `ALREADY_AERATED`; treatment `ALREADY_TREATED` | `src/farmbench/engine/animal-enterprises.ts#careForFishPond`; `src/farmbench/engine/animal-enterprises.ts#aerateFishPond`; `src/farmbench/engine/animal-enterprises.ts#treatFishPond` |
| Scheduler/Night caller | Night recomputes health, survival, growth, oxygen, disease, shortage, and disposal debt | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Persisted state | Health, survival, fingerlings, ration, water stamps, oxygen, disease, and condition persist | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Observation/alert | Water-shortage, oxygen, disease, mortality, health, care-due, and harvest-ready notices | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Recovery action | Care, aeration, treatment, and repair mutate the same persisted fields they observe | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Buyer/disposal gate | Dead and unsaleable lots refused at sale through persisted grade truth | `src/farmbench/engine/animal-enterprises.ts#sellFish` |
| Ledger/NAV settlement | No refusal mints value; only completed paid actions post cash | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass
Evidence class: source-verified
