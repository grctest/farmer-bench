# Consequence audit — sheep

Re-derived 2026-12-29 from the current tree (source-first). No file in `src/`,
`tests/`, catalogs, config, `lat.md/`, or any other prompt folder was modified.
`prior/` and `probes/` were left untouched.

## Scope

The catalog entity `sheep` (`src/farmbench/catalog/data/animals/animals.json`):
housing `pasture`, feed list includes `sheep-mineral` (copper-free) alongside
`layer-ration`/`hay`/`silage`, products `lamb`, `wool`, `manure`, unit band
`8-80` head. Herd ids are persisted `HerdState.id` values; wool lots use
`WOOL-<yearIndex>-<herdId>`. Strictly coupled, in-scope assets:

- Paddocks (`PaddockState`, `grazePaddock`, `restPaddockGrowth`,
  `advancePaddocksNight`, `checkRotation`).
- Mineral channel (`sheep-mineral` vs cattle `mineral-mix`, `applyMineralTick`,
  `assessCopperPoisoning`, `assess_copper_risk`).
- Guardian dogs (`guardian_dog`, `assign_guardian`, `MAX_GUARDIAN_HERDS = 4`).
- Buyers/processors (`sell_product`, `send_to_processing`, `cull_livestock`,
  `manage_livestock action=sell`, `manage_livestock action=auction`,
  `processorDeliveryAcceptance`), disposal (`husbandry_task action=dispose`),
  and the shared consumption outlets (`donate`, neighbour trade, feed diversion,
  custom slaughter, salvage, insurance, collateral).

Out of scope: general crops, finance, machinery, weather beyond the grazing and
fire/seeding couplings named below.

## Run identity

| Field | Value |
|---|---|
| seed | `1` (repeat seeds `2`, `3`) |
| ruleset | `standard` |
| opening scenario | default sheep pasture flock, 8–80 head, no paddock preset |
| observability / detail | `full` / livestock detail `herd` |
| perturbation | `baseline` |
| difficulty | `standard` |
| stance | `pragmatist` |
| horizon | 365 days; 730 days for multi-year flock/copper/wool memory |
| realism seam | current `resolveRunConfig` fixes `rulesetId: 'realism_v1'` (`run-config.ts:236`); the prompt identity records the `standard`/`herd` default. No sheep or wool consequence differs between rulesets (the extra `poultryHpaiDrawEnabled` HPAI draw is poultry-only). |

## Evidence classes

| Class | Meaning in this report |
|---|---|
| **source-verified** | Read directly in the cited current `src/` symbol. |
| **committed-artifact** | Published constant / catalog row / schema in the tree. |
| **runtime-probed** | **None.** No fixed-seed dispatcher probe was authorized or executed. |
| **historical** | Prior `prompt_results/` audit text (lead only, re-checked against source). |

Runtime behaviour was **not** re-probed. No tests, lint, typecheck, `lat check`,
full check chain, or live providers were run. Every consequence below is a
source-derived expectation, not observed engine output (`verification.md`).

> **Post-implementation update (2026-12-30):** runtime regression tests and
> targeted suites have now been run against the fixed tree; see
> `verification.md#post-implementation-verification` and the Implementation
> status section of `findings-and-fixes.md`.

## Overall verdict (post-implementation, 2026-12-30)

**Functional.** Every finding in `findings-and-fixes.md` (F-01 … F-11) is
implemented and verified by the regression suite
`tests/unit/entity-readiness/animals-sheep-consequences.test.ts`; see
`findings-and-fixes.md#implementation-status` and `verification.md` for
commands and results.

### Original audit verdict (historical)

**Partially functional.**

| Dimension | Verdict | Short reason |
|---|---|---|
| Technical support | **Partially functional** | Every neglected, delayed, misconfigured, contaminated, overstocked and unsafely-managed sheep failure seam has a live public trigger, persisted state, an alerting readout and a paid recovery path. Three couplings are incomplete: graded lameness is not fed into the cull/carcass/auction class, no overdue-shear alert exists, and the `moistureTaint` leg of `fleeceConditionGrade` has no live caller. One structural failure (`paddock.fenceOk = false`) has no live writer. |
| Economic result | **Partially functional** | Feed, mineral, vet, chore, cull, wool, disposal and liability postings flow once through `ledger.ts` into `computeNav`; buyer/grade truth is preserved through every sale gate. Under-pricing and gaps remain: `shear_wool` takes a clip at zero cost while `husbandry_task shear` charges 2,000 c; lameness does not price into the cull class until health falls below 75; an unshorn year produces no degraded carry-over clip (only a lower grade when eventually shorn); and a restocked flock ID can launder copper-dose, shear-year, parasite and mortality history. |

## Validated consequences (summary)

- Grazing rotation, residual-height overgrazing (`OVERGRAZE_CEILING_FACTOR = 0.9`),
  parasite gain/decay (`PARASITE_GAIN_PER_GRAZE_DAY = 0.05`,
  `PARASITE_DECAY_PER_REST_DAY = 0.95`), drought forage factor (`0.1`), winter
  ration (`RUMINANT_COLD_UPLIFT = 0.12`), overstocking condition/mortality
  uplift (`HERD_HOUSING_CAPS.sheep = 80`) and pasture regrowth all exist as
  live, reachable, persisted paths.
- The live mortality authority is `livestock-tick-helpers.ts#settleMortality`
  (integer head loss + clamped `mortalityDebt`); `survivorsAfterDays` is
  advisory only.
- Copper dose stamps (cap `MAX_COPPER_DOSE_STAMPS = 16`), `COPPER_TOXICITY`
  outcome, `COPPER_POISONING_MORTALITY_SHARE = 0.2` head kill and the
  `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (112-tick) withdrawal are live on the
  feed route and block every sale outlet.
- Disease spread (`advanceHerdDisease`, `neighbourIntroductionMultiplier`,
  quarantine), vaccination/passive immunity, predation (`predationRisk`,
  `advancePredationNight`, `PREDATOR_CONTROLS`, guardian dogs) and disposal
  compounding are live and persisted.
- Wool clipping (`shearWool` → `applyWoolClip` → `WOOL-<year>-<herd>`),
  fleece grading (`fleeceConditionGrade`), sale-gate refusal
  (`livestockSaleGate` on every outlet) and processor acceptance
  (`processorDeliveryAcceptance`) exist and preserve grade truth against caller
  relabeling.
- Year rollover does **not** reset sheep flock state (only `colostrum` is
  year-reset); restock migration carries disease/quarantine/withdrawal but not
  copper/shear/parasite/care/mortality history (F-04).

## Coverage caveats

- Static audit only: no JSON state snapshots, dispatcher output, seeds or
  mechanical runs were produced.
- `WOOL_KG_PER_HEAD` is published (`3.5`) but has **zero** live callers; the
  live clip yield is `WOOL_LB_PER_SHEEP_SHEARING = 8` lb via `shearingYield`.
  Do not cite `WOOL_KG_PER_HEAD` as the yield authority.
- `paddock.fenceOk = false` is reachable only from seeded/persisted state — no
  tool or Night pass writes it; `fence_check repair` can only restore it. A
  "fence broke" event is a state-preset scenario, not a live action.
- `herd.incident` (fire/spill) is seeded only by a live catalog `fire` event or
  an opened `barn_fire`/`chemical_spill` incident; there is no separate
  sheep- or wool-store fire model beyond that shared herd incident.
- Not covered here (out of scope): crop fires, machinery, general finance and
  weather systems, except where they feed the grazing/fire couplings above.
- See `findings-and-fixes.md` for severity-ranked gaps and
  `causal-chain-matrix.md` for the scenario table.
