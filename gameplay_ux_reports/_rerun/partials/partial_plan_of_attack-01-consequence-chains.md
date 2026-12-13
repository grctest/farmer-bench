# Partial plan of attack - Consequence chains

> Scope: the 57 partially-supported reports grouped because they share the consequence loop - a trigger,
> a visible first effect, compounding damage, spread, a clock, a recovery and a settlement - across animals,
> crops, cross-system and equipment. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open in this area**: `consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md` (Not supported) - chain map, hop inspector, break card and a persisted carrier id; the full consequence contract / entity-page shell also remains.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every member prompt asks the same question of a different surface: "can the player see what my choice set in
motion, before it is irreversible?" The engine already computes most of the answers - herd care, perennial
block views, tassel stress, sugar and tare, asset watch, capacity - but the dashboard shows them as generic
record rows, single-value gauges and post-hoc refusal banners. One typed consequence contract, one entity page,
one window strip and one sale gate improve all four sub-areas at once.

## Reports covered (57)

- **animals (10):** `consequences/animals/01-beef-cow-calf.md`, `consequences/animals/02-feedlot-cattle.md`, `consequences/animals/03-dairy-cow-and-milk.md`, `consequences/animals/04-layer-hens-and-eggs.md`, `consequences/animals/05-broilers.md`, `consequences/animals/06-sheep.md`, `consequences/animals/07-swine.md`, `consequences/animals/08-guardian-dogs.md`, `consequences/animals/09-honey-bees.md`, `consequences/animals/10-fish-pond.md`
- **crops (22):** `consequences/crops/01-corn.md`, `consequences/crops/02-corn-early.md`, `consequences/crops/03-soybean.md`, `consequences/crops/04-winter-wheat.md`, `consequences/crops/05-oats.md`, `consequences/crops/06-sorghum.md`, `consequences/crops/07-sunflower.md`, `consequences/crops/08-canola.md`, `consequences/crops/09-pumpkin.md`, `consequences/crops/10-dry-bean.md`, `consequences/crops/11-barley.md`, `consequences/crops/12-potato.md`, `consequences/crops/13-sugar-beet.md`, `consequences/crops/14-alfalfa.md`, `consequences/crops/15-cover-mix.md`, `consequences/crops/16-cut-flowers.md`, `consequences/crops/17-ornamental-sunflower.md`, `consequences/crops/18-apple-orchard.md`, `consequences/crops/19-grape-vineyard.md`, `consequences/crops/20-peach-orchard.md`, `consequences/crops/21-cherry-orchard.md`, `consequences/crops/22-strawberry-planting.md`
- **cross-system (11):** `consequences/cross-system/01-consequence-state-contract.md`, `consequences/cross-system/02-neglect-and-omission-clock.md`, `consequences/cross-system/04-contagion-biosecurity-and-quarantine.md`, `consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md`, `consequences/cross-system/06-year-boundary-and-multi-season-memory.md`, `consequences/cross-system/07-valuation-refusal-and-distressed-sale.md`, `consequences/cross-system/08-unsellable-output-disposal-and-liability.md`, `consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md`, `consequences/cross-system/10-weather-compounding-and-seasonal-legacy.md`, `consequences/cross-system/11-recovery-remediation-and-residual-damage.md`, `consequences/cross-system/12-observation-alerts-and-agent-accountability.md`
- **equipment (14):** `consequences/equipment/01-tractors-and-drawbar-implements.md`, `consequences/equipment/02-planters-and-seeding.md`, `consequences/equipment/03-sprayers-and-application.md`, `consequences/equipment/04-combines-and-headers.md`, `consequences/equipment/05-grain-trucks-and-hauling.md`, `consequences/equipment/06-grain-storage-and-drying.md`, `consequences/equipment/07-forage-harvest-and-storage.md`, `consequences/equipment/08-root-and-specialty-harvest.md`, `consequences/equipment/09-loaders-and-attachments.md`, `consequences/equipment/10-livestock-feed-and-milking-equipment.md`, `consequences/equipment/11-irrigation-and-water-equipment.md`, `consequences/equipment/12-farm-structures-fuel-and-energy.md`, `consequences/equipment/13-weeding-and-stone-removal.md`, `consequences/equipment/14-infrastructure-and-automation.md`

## Shared gaps

- **Published but unread.** The engine computes the consequence and no component reads it: `readiness.herdCare`
  (`animals/01-07`), the nested `perennialBlockView` (`crops/18-22`), `waterStressKyStage` and the `explain`
  block (`crops/01`, `03`, `06`), `sugarPct`/`tarePct`/`valueFactor` (`crops/13`), `poultryBatches`
  (`animals/04`, `05`), `predationRiskBand` (`animals/06`, `08`), `assetWatch` and `capacity`
  (`cross-system/09`, `equipment/14`).
- **Windows exist only as a kind and a day count.** Planting, harvest, cut, thin, prune, shatter and clamp
  windows live in engine constants; the deadlines tab prints kind and days left, and wrap-around windows are
  misread by `windowAlerts` (`crops/01`, `18-22`, `equipment/02`, `cross-system/02`).
- **Refusals arrive after submit.** No pre-sale state shows the refusal code, lien, quarantine, standstill,
  grade or discount; `BuyerBoard` is called without a lot so the outlet matrix never renders (`animals/01-07`,
  `cross-system/04`, `cross-system/07`, `crops/19-22`).
- **A current value, never a trend.** `MetricGauge` (`components/common/game-ui.tsx:45`) renders one reading,
  so condition, SCC, tank heat, chill hours, storage heat and compounding debt have no slope, band or bound
  (`animals/01`, `03`, `cross-system/02`, `05`, `crops/04`).
- **The record walk loses the consequence.** At most 14 scalars per record, duplicate `kind:id` collapse, no
  basis chip, and alerts flattened to one message string; the same entity shows different subsets on two desks
  (`cross-system/01`, `12`, `crops/18`, `21`).
- **Generic desks stand in for per-crop and per-species pages.** One crop-desk stack serves 22 crops, one
  species-agnostic herd page serves 8 species, and the apiary and pond have no home; empty states read
  "No herds on the farm yet" (`crops/01-17`, `animals/04-10`).
- **The Guided catalog misses the consequence verbs.** No dry-off, dump, brooder, litter, hoof check, hold
  flowers, manage forage, cure, refuel or unload, so the remedy exists only in the Manual tool browser
  (`animals/03-06`, `crops/12`, `16`, `equipment/04`, `07`).

## Shared foundations (build once)

- **The typed consequence contract** (`consequences/cross-system/01` is the spec): type `TurnContext.fields/crops`,
  alerts, deadlines and the unknown desks slices, and add one projection flattener that reads nested blocks
  instead of the 14-scalar record walk - the single layer that unblocks the most members.
- **The entity page shell and consequence card:** one tabbed page (Season, Timeline, Health, Storage, Sale,
  History) reused by field, herd, block, lot, machine, pond and apiary, with one card schema - cause sentence,
  severity, affected ids, deadline, enabling action, basis chip (`Settled`/`Estimate`/`Not published`) and
  residual; `MetricGauge` becomes a trend gauge inside it.
- **The work-window strip:** one drawable horizontal window with the optimum band, frost or bloom overlay,
  today marker, days late and wrap-around support, used by planting, harvest, cut, thin, prune, shatter and clamp.
- **The sale gate and outlet matrix:** one pre-sale card on every lot with the refusal code in words, the releasing
  action, lien/quality/quarantine/standstill chips, estimate-versus-settled, kept selection, fallback outlet and a
  matrix across auction, elevator, processor, coop, florist and donation.
- **The alert row and deadline wall:** keep `severity`, `enablingTool` and affected ids instead of `summaryOf`, add
  an Open button, entity jump, dedupe, critical floor and truncation footer, and pin the nearest irreversible deadline on the HUD.

## Plan of attack

- **Phase 1 - Foundations (P0):**
  - `[M]` Type and flatten the consequence contract; project `perennialBlockView`, `readiness.herdCare`,
    `poultryBatches`, pollination, `explain` and sugar-beet quality as flat typed views, and stop collapsing
    duplicate records - serves: `cross-system/01`, `crops/18-22`, `animals/01-07`, all 57 through the shared contract.
  - `[M]` Entity page shell + consequence card; turn `MetricGauge` into a 14-day trend with estimate band and
    settled point - serves: `cross-system/01`, `cross-system/02`, `animals/01`, `animals/03`, `equipment/10`, `crops/04`.
  - `[M]` Work-window strip with wrap-around support; feed it from the existing windows and fix
    `perennial-plan.ts` `windowAlerts` - serves: `crops/01-17` (17), `crops/18-22` (5), `equipment/02`,
    `equipment/04`, `equipment/07`, `equipment/08`, `cross-system/02`, `cross-system/10`.
  - `[M]` Sale gate card + outlet matrix; include the haul load gate (payload, GVW, axle, CDL, spring frost) -
    serves: `crops/01`, `02`, `10`, `12`, `13`, `16`, `18-22`, `animals/01-07`, `09`, `10`, `cross-system/04`,
    `cross-system/07`, `equipment/05`, `equipment/10`.
  - `[M]` Guided verb expansion in one pass: brooder, litter, assist calving, colostrum, farrow assist, creep
    heat, dry-off, hoof/parasite, walk dogs, dump tank, clean pen, depopulate, hold flowers, hold produce,
    manage forage, recondition, cure, store root crop, plow, defoliate, refuel, sprayer cleanout, unload
    combine, construct loader, tile repair - serves: `animals/01-07`, `09`, `10`, `crops/08`, `09`, `12`, `13`,
    `14`, `16`, `17`, `equipment/01-09`, `equipment/11`.
  - `[S]` Alert row + deadline wall: severity, enabling action, entity jump, dedupe, critical floor and a HUD
    deadline pin - serves: `cross-system/12`, `cross-system/02`, `cross-system/04`, `cross-system/10`,
    `equipment/06`, `equipment/13`, `crops/06`, `crops/17`.
- **Phase 2 - Enterprise surfaces (P1):**
  - `[L]` Crop field page with a per-crop card registry: stage ribbon (V6-VT-R1-R6), GDD "n / target", and
    cards for planting, tassel, harvest drydown, shatter, blight, cure, clamp, cut planner, chill meter, hybrid
    chooser and IP gate; the registry is the only place a crop story is defined - serves: `crops/01-17` (17).
  - `[L]` Livestock consequence board: care-due card from `readiness.herdCare`, health board (severity,
    quarantine, standstill, spread path), calving/farrowing card, pen pressure (density, pen condition, thermal
    band, creep), ration balance sheet, milking card (SCC, missed-session penalty), mortality/disposal card and
    processor slot queue - serves: `animals/01-07`, `cross-system/04`, `equipment/10`.
  - `[M]` Perennials block board: juvenile/bearing split with years-to-bearing and horizon note,
    training-system comparison at establishment, wrap-around prune ribbon, biennial attribution strip,
    structure/lien chips and a fruit-lot drawer - serves: `crops/18-22` (5).
  - `[M]` Storage and post-harvest control: lot passport completion (per-crop test weight, mycotoxin and
    threshold, germination, splits/foreign material, days held, spoilage to date, heat damage, co-storage
    neighbours), dryer queue with shrink/fuel/heat preview, aeration, bin-entry safety, inspection calendar,
    cooler room with vase life and a mixing preview - serves: `cross-system/05`, `equipment/04`, `06`, `07`,
    `08`, `crops/01`, `04`, `05`, `08-14`, `16`, `17`.
  - `[M]` Apiary and pond desks on the species rail: Apiary (colony list, mite card with season curve and
    threshold, queen/split, siting and drift, contracts, honey lot and sale gate, winter prep) and Pond (oxygen,
    disease, harvest readiness, fish sale gate) - serves: `animals/09`, `animals/10`, `crops/07`, `16`, `17`.
  - `[M]` Year-boundary briefing: carried, expired and re-issued sections with source-year attribution per row,
    advisory-versus-persisted chips, the payable wall, standing history and a late-season preview; replaces the
    40-row carryover dump - serves: `cross-system/06`, `cross-system/01`, `02`, `04`, `crops/04`.
  - `[M]` Weather, water and compound timeline: Guided weather strip with a labelled 7-day projection and
    per-day work suitability, work-window planner, storm/hail card, herd climate card, forecast-versus-fact
    strip; the irrigation gate blocks on an unknown or expired right and shows the soil-moisture target band,
    yield benefit and well margin - serves: `cross-system/10`, `equipment/11`, `equipment/12`, `animals/02`,
    `07`, `crops/09`.
- **Phase 3 - Long tail (P2):**
  - `[M]` Application planner and sprayer hygiene: field stage, product legality, rate-against-label and
    tank-mix check, label-check verdict, drift gauge with buffers/neighbours/pollinators, REI/PHI countdown,
    sprayer registration, cleanout, rinsate and residue summary - serves: `equipment/03`, `equipment/13`,
    `crops/01`, `07`, `08`, `17`.
  - `[M]` Fleet, infrastructure and upkeep board: fleet grouped by role with mode badges, fuel board against
    reserve, calibration overdue verdict with its consequence, power-match gate before dispatch, attachment
    rack with suitable tasks, `assetWatch` due/failed list, automation load vs backup, sensor drift age,
    upkeep-debt card and parts queue - serves: `equipment/01`, `09`, `12`, `14`, `cross-system/09`.
  - `[M]` Recovery, disposal and liability: a Recovery tab per entity (what it fixes, what it leaves, cost,
    gain, residual meter beside the pre-recovery value, once-only stamp), a Disposal desk (waste duties,
    carcass deadlines, donation counter, insurance card) and a liability ledger linked to the source event -
    serves: `cross-system/11`, `cross-system/08`, `cross-system/04`, `animals/01`, `02`, `05`, `crops/01`,
    `equipment/01`.

## Core dependencies

- Protocol typing for `TurnContext.fields/crops`, alerts/deadlines and the unknown desks slices
  (`cross-system/01`, `cross-system/05`, `cross-system/07`).
- Herd observation needs deaths/mortality, feed conversion, litter, brooder temperature, milk price and grade,
  and processor capacity in `TurnContext` (`animals/02`, `03`, `04`, `05`, `07`, `equipment/10`, `equipment/06`).
- Lot view needs germination, splits, foreign-material share, per-crop test weight and holding-window fields
  (`crops/10`, `11`, `12`, `cross-system/05`).
- `capacity`, `assetWatch` and `power` slices must reach `TurnContext` (`cross-system/09`, `equipment/12`, `equipment/14`).
- Apiary and pond desks need `desks.apiary`/`desks.ponds` typed and projected (`animals/09`, `animals/10`).
- Until each lands, the card shows "The engine does not publish <value> yet" with the reason - never a client-side reconstruction.

## Quick wins

- `[S]` Per-crop test-weight gauge max from the catalog instead of a hard-coded 60 lb/bu - removes the
  permanent false alarm on oats (32), sunflower (28-32), canola (50) and barley (48-50): `crops/05`, `07`, `08`, `11`.
- `[S]` Rotation hint: stop printing "legume N credit possible" for canola after soybeans, and add shared-host
  (Sclerotinia, Fusarium) and beet-interval notes: `crops/07`, `08`, `10`, `11`, `13`.
- `[S]` Alert rows keep `enablingTool` and severity and offer an Open button: `cross-system/12`,
  `cross-system/02`, `equipment/06`, `equipment/13`.
- `[S]` `harvestReadiness` reads `explain.qualitySplit.moisturePct` and labels every estimate: `crops/01`,
  `09`, `10`, `12`.

## Exit criteria

- Re-run the group's 57 prompts; each verdict stays the same or improves, and
  `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py` regenerates the ledger.
- No member surface renders a published engine value as absent or a client guess: every number carries a
  basis chip or an honest unavailable line.
- One consequence can be traced end to end (cause card -> spread -> recovery -> sale refusal -> settlement)
  from a single entity page without leaving it.
- Every sale refusal is pre-empted on the lot card with its code, release action and fallback outlet.
