# Gate 9 — Settled and durable

Run identity: seed 1, standard, 730-day horizon for rollover. Runtime not re-probed.

| Posting | Authority | Evidence |
|---|---|---|
| Seed / lime | Planting completion | `crop-completion.ts#applyPlantCompletion` |
| Cutting / baling labour | Forage work-order completion | `forage.ts#applyForageWorkOrderCompletion` |
| Bale sale / receivable | `postLedgerEntry` + sale path | `market-sale-paths.ts`, `engine/ledger.ts` |
| Manure / N credit | `applyNutrients` on grazing/termination | `intercropping.ts:25` |
| NAV | `computeNav`; perennial stand valued by `perennialStandValueCents` | `engine/scoring.ts#computeNav`; `scoring.ts:1208`; `realism/zone-nav.ts:60` |
| Invariants | `assertStateInvariants` | `engine/state/invariants.ts` |

Duplicate cut completion is guarded by the annual cut guard
(`forage.ts#forageFieldCutThisYear`). **Verdict: pass (source-verified; replay not re-probed).**
