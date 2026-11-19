# 02 — Poultry lifecycle and hatchery

**Priority: P0** · Merged from: gaps_d/02

Poultry is currently purchased as ready-made head count within housing caps, followed by
daily husbandry chores (brooder warmth, litter, egg collection, fox raids, predator
proofing). The biological chain real flocks run through — set eggs → hatch → rear pullets →
lay → molt/replace — does not exist. A source comment even says "layers/broilers use
hatchery", but no hatchery mechanics are implemented.

## Why it matters

- **Long-lead commitments under uncertainty**: setting eggs today means chick revenue (or
  loss) months out; the agent must commit incubator and brooder capacity against forecast
  egg/feed prices and flock-health risk — planning under irreversibility.
- **Staggered capacity scheduling**: incubator capacity × hatch windows × brooder space ×
  grower space is a pipeline-scheduling puzzle that stresses the scheduler and carry-over
  rules.
- **Care-chain accountability**: hatch outcomes, brooding losses, and layer programs give
  the animal-care ledgers real temporal structure instead of daily checkboxes.
- **Eggs are the only on-farm non-alive animal product** (live birds go to the abattoir —
  see the combined-plan exclusion 14), which makes flock turnover and egg quality the whole
  on-farm poultry economics.

## What exists today (do not rebuild)

- Species purchase with housing caps; confined vs range tradeoff (health premium vs fox-raid
  exposure); brooder micro-environment with cold pile-smother and heat-panting losses
  (`lat.md/livestock-systems.md` §Welfare and husbandry).
- Species-specific chores: brooder checks, litter management, egg collection, guardian-dog
  walks (`lat.md/livestock-systems.md` §Species-specific husbandry).
- Growth curves including broiler starter/grower ration phases; welfare banding and
  premiums (`lat.md/livestock-systems.md` §Nutrition and growth).
- Egg/meat sale paths; processor queue capacity and auction fees
  (`lat.md/tool-plumbing.md` §Livestock sales and processing).
- Breeding windows and gestation for other species; layers/broilers are correctly exempt
  from gestation — this doc adds their own lifecycle instead.

## What to build

### State

Optional `poultryCycle` seam on enabled herds: `flockEpoch`, incubator capacity, batch
records (`setDay`, `candlingDay`, `hatchDay`, `placementDay`, `birdCount`, `phase`),
`photoperiodHours`, `moltState`, egg-quality counters (shell breakage rate, grade mix).
Canonically omitted when absent (`lat.md/state-model.md` §Core and extensions).

### Night passes

- `advanceHatcheryNight`: incubation day advance; hatch roll on a new `hatchery` RNG
  stream (fertility × temperature stability × contamination — dirty incubators and power
  excursions reduce hatch); candling removes clears at the candling checkpoint; chick
  intake cost posts to the ledger.
- `advanceLayerProgramNight`: photoperiod-driven lay multiplier (light hours stimulate vs
  restrict), forced-molt dip and recovery curve, shell-quality drift with flock age,
  breakage-rate drift. All presence-gated so bought-in flocks without the program seam
  keep today's behavior exactly.

### Pullet rearing and placement

- Layers pass through an ~18-week rearing phase (grower ration, light restriction) before
  first egg — egg revenue can no longer start on purchase day.
- `place_chicks` moves a hatched batch into brooder then grower housing, bounded by
  `checkHousingCapacity`; all-in/all-out with a downtime-cleaning chore between broiler
  flocks (the barn-scheduling core of a broiler operation).
- Flock turnover planning: spent-hen value decay vs pullet cost vs a gap in egg income —
  the agent times replacement.

### Tools

`set_incubator_eggs`, `get_hatchery_status`, `place_chicks`, `set_layer_light_program`,
`start_forced_molt`, `candle_incubator_batch` — registered in the livestock group
(`lat.md/tool-catalog.md` §Field and animals), following the handler-table pattern
(`lat.md/tool-plumbing.md` §Livestock action tables).

### Catalog

Incubator profiles (capacity, energy draw, candling cost), layer breed photoperiod response
curves, molt program bands, hatch-rate baselines, pullet rearing cost bands — sourced or
provisional-tagged (`lat.md/catalog-domains.md` §Registers and realism data).

### Integration points

- Brooder temperature and hygiene ride the existing species chores; placement consumes the
  existing housing caps; egg product units still flow through the existing collection
  chore and sale paths — this doc adds lifecycle, not a second egg economy.
- Egg shell quality responds to nutrition phase and flock age through the existing ration
  and welfare surfaces — coarse macro quality only.
- Invariants: batch date ordering, capacity bounds, molt state machine in the livestock
  invariant pass (`lat.md/invariants.md` §Livestock and community).
- Scoring neutrality: chick costs and losses post to the ledger; no new score paths.

## Out of scope here

Egg washing, candling-for-food, refrigeration rules and other micro food handling
(exclusion 4); on-farm slaughter of any kind (exclusion 14 — spent hens and broilers are
sold live through existing processor/auction paths); heat detection/reproductive-tech
items do not apply to poultry and stay excluded generally.

## First slice

1. `set_incubator_eggs` + `advanceHatcheryNight` with a seeded hatch roll.
2. Brooder placement bounded by housing caps with a downtime-cleaning chore between flocks.
3. One photoperiod decision and an age-driven shell-quality drift.
4. A forced-molt action with its dip/recovery curve.
5. One persona: "replace an aging flock without an egg-income gap".

## Agent test

"Set eggs in March for a June placement: balance incubator capacity, brooder space, and
grower feed cost against the egg-price forecast; decide whether to molt the old flock once
more or replace it; hit the hatch-rate expectation or diagnose the incubator."

## Acceptance criteria

- Absent seam: purchased flocks behave exactly as today; standard hashes unchanged.
- Hatch, mortality, and lay outcomes are deterministic by seed and bounded by catalog.
- Egg revenue cannot begin before the rearing window completes.
- Invariants reject batches with impossible dates, over-capacity placement, and molt states
  out of machine order.
- An exploit probe confirms no free-win loop (e.g., zero-cost infinite hatch reuse).

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/livestock-systems.md` §Nutrition and growth | Growth curves and ration phases to hang rearing on |
| `lat.md/livestock-systems.md` §Species-specific husbandry | Chore pattern for brooder/candling checks |
| `lat.md/livestock.md` §Detail levels | Where cohort-level poultry detail plugs in |
| `lat.md/community-welfare.md` §Animal care | Care ledgers gain temporal obligations |
| `lat.md/tool-plumbing.md` §Livestock action tables | Handler-table pattern for new actions |
| `lat.md/finance-night.md` | Night ordering discipline for the new passes |

**Absence check** (from gaps_d/02): `rg '(incubat|hatchery|candling|buyChicks|poultryPlacement|molt|forcedMolt)' src` → only the stale "layers/broilers use hatchery" comment; re-run before implementation.
