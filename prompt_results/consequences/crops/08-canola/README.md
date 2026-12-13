# Consequence audit - canola (spring type)

Target: `prompt_results/consequences/crops/08-canola/` (overnight re-run batch).
Source prompt: `prompts/consequences/crops/08-canola.md`.

## Scope

What follows a neglected, delayed, mistimed, unharvested or mis-stored `canola`
stand: early frost and crusting on tiny seed, no hives, drought/heat at
flowering, pod shatter and seed drop, no harvest, damp small-seed self-heating,
and specialty-oil / contract settlement. The negative legume-credit claim is
verified at its live call site. Sunflower is used only as an oilseed comparison.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeat identity `2`, `3`; nothing run) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` - one 40-acre leased field `F-001`, no stand |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (730 for year-boundary) |
| Weather seams | `realism_v1` for crusting and small-seed storage reasoning |

## Evidence classes

- **source-verified** - read in current source.
- **committed-artifact** - catalog JSON / lat.md / CHANGELOG.
- **runtime-probed** - none. Runtime behaviour was **not re-probed**: no simulator,
  dispatcher, tests, lint/typecheck/`lat check`, full check chain or provider.
- **historical** - prior `prompt_results/consequences/crops/canola/` report.

## Overall verdict

**Partially functional.**

Canola's defining traits are all live: the 5.5 lb/ac catalog seed rate becomes
605,000 seeds/ac through `seedRateSeedsPerAcre`, the 0.65 final stand is applied
to yield at planting and published as the replant target, `fs25_boosted`
pollination has live flowering and harvest callers, pod shatter has both a
generic and a canola-specific curve, the crust/replant alert names a deadline and
`plant_field`, and the legume N credit and +2% rotation bonus are both explicitly
excluded for canola. Small-seed lots are stored and settled on the 50 lb/bu
catalog basis.

The gaps are in valuation and storage risk: a signed `canola_oil` specialty
contract does not lift the 0.8x harvest fallback; oilseed heating/mycotoxin
thresholds start at 14-15% moisture although the catalog safe band is 8-10%; the
dryer allows 60 C air although the catalog handling note says 43 C for oilseed;
and the two shatter curves compose without a pinned product test.

## Separate results

- **Technical support: Functional.** Every canola path (plant, crust/replant,
  harvest, store, dry, sell, specialty) is reachable and persists state.
- **Economic result: Partially functional.** Ordinary bushel sales price
  correctly; contract coverage, damp-lot risk and oilseed drying heat are
  under-priced.

## Coverage caveats

- No runtime probe; weather magnitudes are source-derived bands.
- Prior canola report is historical and reconciled in `findings-and-fixes.md`.
