# 49.5 Growth — partially functional

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock growth_curve/age_class` | depth layer via `manageLivestock` | `manageLivestockDepth` | read-only | n/a | reads `avgWeightKg` | `speciesStageReport` | none | `registry-livestock-depth.ts:191-206` | Advisory read ✓ |
| Night growth | scheduler livestock system (`systems.ts:183` `createLivestockSystem`) | `advanceHerdForTick` → `updateLivestock`; detail `advanceHerdDetail` when detail≠herd | weight/condition/product updates, mortality settlement | itself (Night tick) | `avgWeightKg`, `conditionScore`, reserves consumed | notices | herd `valueCents` written down on mortality (`livestock.ts:537-541`) | `livestock-tick.ts:717,809,1482,1567,1844`; `livestock-detail-tick.ts:198` | Executed ✓ |
| FCR baselines | consts | `SPECIES_LIFECYCLE_BASELINES.feedConversionRatio` used as tick growth ratio (`tick:1482`) | gain rate scaled | Night | — | — | sale value via weight | `calibrated-livestock.ts:43`; `livestock-growth.ts:48` `SPECIES_GROWTH_CURVES`, `:153` `weightAtAgeKg` | Effective ✓ |

Verified live chain: discipline multipliers (ration completeness, bunk, heat, phase, broiler phase) fold into `effectiveYieldMultiplier`/gain in tick (`:860-876` onward, thermal re-division `:860-871`); `herdSufficiency` scales output once by lower of feed/water sufficiency (lat `livestock-systems.md:59` + tick `:1461`). `weightAtAgeKg` has live callers (cohorts `:679`, depth fallbacks, poultry `:382`) — not dead.

Defects:
- **`feedForGainKg` is dead export (RF49-05, Low):** grep `feedForGainKg(` finds only its definition (`calibrated-livestock.ts:144-149`); tick uses baseline ratio inline. Persona-relevant helper is advisory-only despite prompt listing it — FCR itself is live, the named helper is not.
- `growth_curve` report is stage/weight advice (`speciesStageReport`); it does not publish realised gain, feed consumed, or implied FCR for the last tick (stage 01 observability gap).
- Detail split: `advanceHerdDetail` runs only `night && livestockDetail!=='herd'` (`tick:1844`, `livestock.ts:542`); herd-detail runs get the aggregate path — by design, but persona must know detail level from state (observable via herd status detail param).

Forage cross-check (prompt §4): `setForageBudget`/`forageCoverDays` live in `tools/registry-work-order-forage.ts:239,333` → `engine/forage.ts:1385,1462`; `applyForageWorkOrderCompletion` (`forage.ts:1223`) called by crop-operations (`:1556`); private `baleForage` (`forage.ts:908`) is **not** cited as public — confirmed private helper consumed internally `:1282`. `consumeInventoryQuantity` (`storage-logistics.ts:864`) live in forage `:728,760`.

Gate: Exposed ✓, Reachable ✓, Executed ✓, Effective ✓, Observable ~ (no realised-FCR read), Settled ✓ via weight→value, Repeatable ✓ second cycle uses same Night path (source-verified, runtime not probed).
