# Consequence audit - root and specialty harvest

Source-first audit of misconfigured, delayed, weather-exposed, contaminated or
broken root and specialty harvest equipment, following scope refusal, root
bruising, defoliation timing, stone/soil damage, flower cut timing and cold
chain through grade, buyer rejection, disposal, ledger and NAV.

## Scope

| Asset / current id | Catalog row | Role in this audit |
|---|---|---|
| `potato_harvester_2row` | specialist, tractor mount, 150 hp, 1.8 m, 2 ac/h, scope `potato`, 35-day lead, 6,800,000c | scoped asset |
| `beet_defoliator_lifter` | specialist, tractor mount, 200 hp, 3 m, 2.5 ac/h, scope `sugar_beet`, 42-day lead, 8,500,000c | scoped asset |
| `flower_cutter` | mower, tractor mount, 55 hp, 2.4 m, 2.5 ac/h, `harvest` + `cut_flowers`, scope `cut_flowers`/`sunflower_flowers`, 7-day lead, 850,000c | scoped asset |
| Tractors, root cellar, flower cooler, florist demand, markets | coupling paths only | not scoped assets |

`potato_planter_4row` is audited in prompt 02 and appears here only as a
stand-quality coupling path. All three scoped assets are present in
`src/farmbench/catalog/data/equipment.json` (lines 749, 864, 891) but none is in
the opening fleet (`starting_fleet`, same file): they must be bought. Opening
power units are `utility_tractor_75` (75 hp) and `row_crop_tractor_150`
(150 hp); the 300 hp unit is a 21-day, 16,000,000c purchase.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeat seeds `2` and `3` specified, not executed (no runtime probe authorized) |
| Ruleset | `standard` declared; `resolveRunConfig` always resolves `realism_v1` |
| Opening scenario | canonical `standard` (`CANONICAL_OPENING_ID`) |
| Observability / detail | `full`; livestock detail `herd` per prompt default (`resolveLivestockDetail` defaults `individual`) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for clamp/root-cellar and cooler carryover analysis |
| Zoned fields | `realism_v1` (zones + 1 m grid are on in every run) |

## Evidence classes

- **source-verified** - read from current source in `src/farmbench/**` (every claim below).
- **committed-artifact** - read from shipped catalog JSON (`equipment.json`, crop JSON, `markets.json`, `seed.json`) or committed docs/reference text.
- **runtime-probed** - none. No probe was authorized and no runtime was re-probed.
- **historical** - prior `prompt_results/` reports, used only as leads in
  `findings-and-fixes.md`.

## Overall verdict

**Partially functional.**

Per asset:

| Asset | Technical support | Economic result |
|---|---|---|
| `potato_harvester_2row` | Partial. Harvest binding, root bruise/stone dockage, cure/blight grade, holding-window alerts, frost exposure, cellar rot, spot/direct sale and resale/auction are wired. No specialist cleanout/calibration, no cure process, and the potato outlet-grade matrix is advisory only. | Accessible but dear: T2 certification plus 6,800,000c, 35-day lead, 150 hp tractor already opening. Late-season purchase is refused by the planting-window guard unless the used listing is taken. |
| `beet_defoliator_lifter` | Partial. Harvest window, weather forecast gate, sugar/tare grade, clamp condition, sucrose decay and frost are wired; no defoliation/topping operation exists, the 6% lifter-breakage check reads the tractor instead of the lifter, and the 200 hp requirement needs a second capital purchase. | Heaviest chain: T3 certification + 8,500,000c lifter + 16,000,000c 300 hp tractor against 10,000,000c opening capital, with 42-day and 21-day leads. Financing is required. |
| `flower_cutter` | Partial. Cut-window readiness, cooler-required harvest, capacity-gated holding, vase-life decay, florist/cull channels, demand settlement and paid disposal are wired. Direct-channel sale does not apply the failed-cooler cull override, the annual demand cap is enforced only by `settle_florist_demand`, and there is no cutting-bar sanitation. | Cheapest entry (850,000c cutter, 400,000c cooler) but it needs a 4-person hand-cut crew and PPE gloves; florist prices are estimate/low confidence. |

## Caveats

- Runtime was not re-probed: no tests, lint, typecheck, `lat check`, full checks
  or live providers were run for this audit. Every verdict is source-derived.
- Several magnitudes (`potato` cure/storage, sugar-beet bands, flower grades,
  florist demand 120-480 bunches) are catalog `estimate`/`low` confidence, not
  calibrated buyer quotes.
- Prior reports in this folder are historical; their findings are re-adjudicated
  in `findings-and-fixes.md` under "Resolved since prior audit".
