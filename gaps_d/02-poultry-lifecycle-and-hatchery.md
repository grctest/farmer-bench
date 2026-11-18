# Gap 02 — Poultry lifecycle: hatchery, placement, and layer programs

**Priority: P0** · Kind: production depth (animal care)

Poultry in FarmBench is purchased as ready-made head count: `buy_livestock` sells
layer/broiler head within housing caps, and the rest is daily husbandry (brooder warmth,
litter, egg collection, fox raids, predator proofing). The biological chain that real poultry
flocks run through — set eggs → hatch → rear pullets/broilers → lay → molt/replace — does not
exist. A source comment even says "layers/broilers use hatchery", but no hatchery mechanics
are implemented (verified: no `incubat`/`hatchery`/`candling` handlers in `src/`).

## What exists today (do not rebuild)

- Species purchase with housing caps, confined vs range tradeoff (health premium vs fox-raid
  exposure), predator proofing, brooder micro-environment (cold pile-smother, heat panting),
  farrowing creep warmth (`lat.md/livestock-systems.md` §Welfare and husbandry,
  `lat.md/community-welfare.md` §Housing and pasture).
- Species-specific chores: brooder checks, litter management, egg collection, guardian-dog
  walks (`lat.md/livestock-systems.md` §Species-specific husbandry).
- Growth curves incl. broiler phases (starter/grower rations), brooder neonatal losses,
  welfare banding and premiums (`lat.md/livestock-systems.md` §Nutrition and growth).
- Egg/meat sale paths (`meat-chicken` priced per lb; spent hens per head), processor queue
  capacity (`lat.md/tool-plumbing.md` §Livestock sales and processing).
- Breeding windows for gestating species; layers/broilers explicitly exempted from gestation
  (source: `registry-livestock-husbandry.ts`).

## What is missing

1. **Hatchery / incubation cycle.** No egg setting, fertility/candling, hatch rate, hatchery
   capacity, chick cost, or chick biosecurity (all-in/all-out, hatch-day disease risk).
   Purchasing "head" skips the single largest operational commitment in real poultry.
2. **Pullet rearing before lay.** Layers do not pass through an ~18-week rearing phase with
   grower feed, light restriction, and vaccinate-in-water costs; egg revenue can start as
   early as the purchase day.
3. **Layer photoperiod and molt programs.** No daylength manipulation (stimulate vs restrict
   lay), no forced-molt cycle to renew flock persistency, no lay-curve response to program
   (verified: no `molt`/layer-daylength handlers in `src/`). Crop photoperiod exists
   (`lat.md/crops.md` §Crop development) but poultry lighting does not.
4. **Egg quality and breakage.** No egg mass grade, shell quality from nutrition/age, candling
   of set eggs, or breakage rate in collection — eggs are "product units" on a chore.
5. **Flock turnover planning.** No replacement-window logic (spent-hen value decays, pullet
   cost, gap in egg income), no integrated breeder→layer chain. `replacementRate` exists for
   genetics-based herds (`lat.md/livestock-systems.md` §Genetics and breeding) but not for
   bought-in poultry.
6. **Broiler placement batches.** Placement is a lump purchase rather than staggered batches
   with grow-out length, downtime cleaning between flocks, and barn scheduling — the core
   scheduling problem of a broiler operation.

## Why this matters for agentic evaluation

- **Long-lead commitments under uncertainty**: setting eggs today means chick revenue (or
  loss) months out; agents must commit incubator/brooder capacity against forecast egg/feed
  prices and flock health risk — a genuine planning-under-irreversibility test.
- **Staggered capacity scheduling**: incubator capacity × hatch windows × brooder space ×
  grower space is a pipeline-scheduling puzzle that stresses the agent's use of the scheduler
  and carry-over rules (`lat.md/scheduler.md`).
- **Care-chain accountability**: hatch outcomes, brooding losses, and layer programs give the
  animal-care ledgers (`lat.md/community-welfare.md` §Animal care) real temporal structure to
  fail or succeed across, instead of daily checkboxes.

## Implementation sketch

- **State**: optional `poultryCycle` herd seam: `flockEpoch`, batches (`setDay`,
  `hatchDay`, `placementDay`, `birdCount`, `phase`), `incubatorCapacity`, `photoperiodHours`,
  `moltState`, egg-quality counters. Canonically omitted when absent
  (`lat.md/state-model.md` §Core and extensions).
- **Night pass**: `advanceHatcheryNight` — incubation day++, hatch roll on a new
  `hatchery` RNG stream (fertility × temperature stability × contamination), chick intake
  cost posts to ledger; `advanceLayerProgramNight` — photoperiod-driven lay multiplier,
  molt-driven dip and recovery, shell-quality drift with age.
- **Tools**: `set_incubator_eggs`, `get_hatchery_status`, `place_chicks`,
  `set_layer_light_program`, `start_forced_molt` — registered in the livestock group
  (`lat.md/tool-catalog.md` §Field and animals), with dry-run support added if the domain
  opts into `DRY_RUN_DOMAINS` (`lat.md/tool-domains.md` §Dry run).
- **Husbandry coupling**: reuse species-chore patterns for brooder temperature and
  candling checks (`lat.md/livestock-systems.md` §Species-specific husbandry); broiler
  placement consumes brooder/barn housing caps already enforced by
  `lat.md/livestock-systems.md` §Housing and grazing.
- **Catalog**: incubator profiles (capacity, energy, candling cost), layer breed photoperiod
  response curves, molt program bands — sourced/provisional per
  `lat.md/catalog-domains.md` §Registers.
- **Invariants**: batch date ordering, capacity bounds, molt state machine in the livestock
  invariant pass (`lat.md/invariants.md` §Livestock and community).
- **Scoring neutrality**: purchase cost and losses hit the ledger; no new score paths —
  keep exploit-bot and calibration gates green (`lat.md/validity.md` §Exploits).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/livestock-systems.md` §Nutrition and growth | Growth curves/ration phases to hang rearing on |
| `lat.md/livestock-systems.md` §Species-specific husbandry | Chore pattern for brooder/candling checks |
| `lat.md/livestock.md` §Detail levels | Where cohort-level poultry detail plugs in |
| `lat.md/community-welfare.md` §Animal care | Care ledgers gain real temporal obligations |
| `lat.md/tool-plumbing.md` §Livestock action tables | Handler-table pattern for new actions |
| `lat.md/scheduler.md` | Batch/hatch windows as work orders where crew is consumed |

**Absence check**: `rg '(incubat|hatchery|candling|buyChicks|poultryPlacement|molt|forcedMolt)' src/*.ts` → only the stale "layers/broilers use hatchery" comment; purchase path is head-count.
