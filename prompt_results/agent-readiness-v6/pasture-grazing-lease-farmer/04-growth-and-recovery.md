# Stage 4 — Growth and recovery (81)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | no public `rest_paddock` action exists (grep: only engine `restPaddockGrowth`/`restPaddock` aliases) ✔ prompt caution holds; rest happens inside `rotate_pasture` |
| Field-pasture regrowth | Night in livestock tick: fields with pastureAcres grow `pastureGrowthKgHa(precip, N, stageByDay, droughtFactor)` capped 4,000 kg/ha (`engine/livestock.ts:420-444`) — **live caller** ✔ (only when livestock system present, night phase) |
| Paddock regrowth | `restPaddockGrowth` (`grazing.ts:298-349`): growth toward ceiling, parasite ×0.95^days (`PARASITE_DECAY_PER_REST_DAY:92`), ceiling recovery past 21 rest days. But housing-tool adapter `grazingPaddockFor` anchors `forageCeilingKgHa = forageCeilingMaxKgHa = max(1, current forageKgHa)` (`registry/housing.ts:60-73`) and `restHousingPaddock` does the same (`:91-105`, days fixed 7) ⇒ regrowth capped at pre-rest forage (zero net growth), ceiling degradation from `grazePaddock` (`grazing.ts:265-267`) is **dropped on persist** (graze mapping copies only restDays/forage/residual/parasite, `housing.ts:517-523,635-641`) |
| Night caller | none for paddocks (stage 3); intercropping cover paddock is a separate field seam (`intercropping.ts:243`) |
| State | housing paddock carries no ceiling fields — degradation/recovery cannot persist by construction (adapter comment admits this `:78-81`) |
| Observation | parasite/rest readout (`observe-views.ts:662-688`) |
| Ledger | via reserve credit stage 6 |
| File:symbol | `engine/grazing.ts#restPaddockGrowth`, `#grazePaddock`; `engine/livestock.ts` pasture regrowth; `tools/registry/housing.ts#grazingPaddockFor/#restHousingPaddock` |
| Verdict | Field pasture: functional regrowth. Paddock: **recovery loop not functional** (Medium F-GRAZE-6) — overgraze→degrade→rest→recover exists in the pure engine but the tool adapter discards ceiling state every call, and rest adds a fixed 7 days per rotate regardless of elapsed calendar days (time-independent rest farming, stage 3). |

`manureHandlingEconomics` owner check (prompt §4): grep shows the symbol lives in `grazing.ts` per prompt note (not `housing-grazing.ts`); no finding hangs on it — noted as located, not traced further (out of persona scope).
