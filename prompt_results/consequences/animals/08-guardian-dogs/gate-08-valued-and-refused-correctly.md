# Gate 8 — Valued and refused correctly

No dog saleable output exists, and every sale, donation, pledge, or relabel attempt is refused while predation losses price through protected-herd gates.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `guardian_dog` catalog has empty `products`; `sell_product`/`send_to_processing` attempted on dog ids | `src/farmbench/catalog/data/animals/animals.json` (committed artifact); `src/farmbench/tools/registry/markets.ts#marketsToolEntries` |
| Registration/availability predicate | Species-gated chores and sale gates reject dog-labelled products | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Handler | `speciesForLivestockProduct` has no dog case; sale returns `INVALID_SALE`/`UNKNOWN_ID` | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Engine mutation | Caller price marks rejected for product lots; state-derived grades rule | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` |
| Scheduler/Night caller | Predation kills reduce protected-herd head through the mortality settlement | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Persisted state | Protected-herd condition, withdrawal, and quarantine persist into every outlet | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Observation/alert | Buyer standing and refusal codes name the persisted cause | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Recovery action | Reassignment or predator control restores cover; no relabel restores value | `src/farmbench/engine/predation.ts#assignGuardian` |
| Buyer/disposal gate | `DEADSTOCK_NOT_SALEABLE` plus withdrawal/quarantine blocks at every livestock outlet | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Ledger/NAV settlement | Only lawful protected-herd sales and disposal costs reach cash and NAV | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
