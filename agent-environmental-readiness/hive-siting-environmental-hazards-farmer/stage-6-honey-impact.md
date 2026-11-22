# Stage 6 — Honey impact

The persona's payoff is honey: lethal siting should reduce colony strength, honey gain and saleable honey. The *channels* are real — health feeds honey and hive value, harvest mints graded lots, and sale settles cash — but because the siting/drift health debits are masked by `+1/tick` recovery, a season on a lethal site produces essentially the same honey and NAV as a safe site.

## What works

- `updateColony` (`src/farmbench/engine/bees.ts:183-207`) computes `honeyKg = prev + nectarFlow * (population/10000) * (colony.healthPct/100) * forageWeather` (`:191-196`). Health therefore genuinely scales honey gain, and lower population scales it too. `pollinationContribution = healthPct * population` (`:210-213`).
- Hive NAV is health- and population-linked: `valueCents = hive_value_cents * (population/starting_population) * (healthPct/100) + syrupReserveValueCents` (`bees.ts:935-940`). Winter feed shortfall cuts both health and population (`:887-907`), and queenlessness raises mortality (`:682-683,755-758`).
- Placement affects honey through `placementFactor` (`apiary-quality.ts:54` via `near_bloom_placement_factor = 1.15`) and bloom nectar (`bees.ts:710-743`), and forage weather through `forageIndex` (`bees.ts:737-743`; [[lat.md/weather#Field weather]]). [[lat.md/livestock#Apiary]]
- `manage_bees action:harvest` mints a graded honey lot and posts a balanced ledger (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:160-267`): worst-grade multiplier, `valueCents`, inventory debit / `livestock_sales` credit, labour debit / cash credit, capped chain-audit entry, and colony `honeyKg` drawn down. `sell_product` with `honey_extracted` prices from state-owned grade/quality (`registry-livestock-sales.ts:224-228,466,698`), so honey reach cash and NAV; [[lat.md/enterprise-economics#Apiary quality]].

## What is broken or missing for an AI agent

- **Siting hazards never reach honey in a season (F-01).** The stock/water debit is `−0.375/tick` (`bees.ts:786`) while `updateColony` restores `+1/tick` at low mite (`:201-206`) and mite cannot climb while health is 100 (`:197-200`). A lethal-site colony pins at 100% health, so the health term in `honeyKg` (`:195`) and in `valueCents` (`:939`) is identical to a safe-site colony. The single-tick unit test (`apiary-hive-management.test.ts:175-180`) observes a transient deficit that a 365-day run erases.
- **Drift is likewise transient (F-01/F-04).** A −5 hit at `p = 0.1` (`catalog/data/apiary/apiary.json`) on at most one tick/day recovers in ~5 ticks under `+1/tick`, so honey loss is a small blip.
- **`siteKind` does not change `placementFactor`.** `manageBeesPlace` derives `placementFactor` only from the three-value `site` (`registry-livestock-bees-actions.ts:62-75`); a colony with `site: 'yard'` but `siteKind: 'stock_route'` still gets the full 1.0 yard flow. The hazard is expressed only through health, which is masked.
- **No reconciliation for the agent.** `get_apiary_quality` shows `honeyKg` and grade (`foundation.ts:412-424`) but no "lost to siting/drift" figure; `buildObservation` has no honey-loss view ([[lat.md/tool-domains#Schema fallbacks]]). An agent cannot attribute a yield shortfall to a site.
- **Pollination contract revenue is also health-gated** (`bees.ts:982-987` requires population > 0 and health > 0), but since health never collapses from siting, bad siting cannot void a contract either.

## How to fix

- After F-01/F-04 make the hazard durable: persist a `sitingHealthPenalty`/`driftExposureFactor` on the apiary entry and fold it into `nectarFlow` (`bees.ts:744-753`) and `valueCents` (`bees.ts:935-940`), rather than relying on a health value that self-heals.
- Derive `placementFactor` from the full site score (`assessHiveSiting` + `driftDepositionFactor`) so hazardous `siteKind`s carry a honey penalty even when `site` is nominally safe.
- Add `honeyLostToHazardsKg`/`sitingHealthPenalty` to `get_apiary_quality` (`foundation.ts:382-427`) and a harvest reconciliation line in `registry-apiary-harvest.ts:238-267`.
- Add a seeded counterfactual test: same seed, identical colonies, `stock_route` vs `yard` (and sheltered vs `spray_adjacent`) → assert lower `honeyKg`, lower grade-adjusted `valueCents` and lower terminal NAV on the hazardous arm.

## Evidence

Source-verified: `bees.ts:183-213,682-683,710-777,887-940,982-987`; `registry-livestock-bees-actions.ts:62-75`; `registry-apiary-harvest.ts:160-267`; `registry-livestock-sales.ts:224-228,466,698`; `foundation.ts:382-427`; `catalog/data/apiary/apiary.json`; `tests/unit/engine/apiary-hive-management.test.ts:175-180`. Runtime probe unavailable (environment EIO), see folder README.
