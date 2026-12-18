# Consequence audit — corn (`corn`)

Scope: `corn` and its direct aliases/comparisons (`corn_early`, `soybean` rotation legacy).
Audit of neglected, delayed, mistimed, unharvested and mis-stored corn. This is a fresh
source-first audit; prior reports in this folder were read only as historical leads.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Opening scenario | canonical `standard` opening (`CANONICAL_OPENING_ID`), one 40-acre field `F-001`, fallow at opening |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and next-season claims |
| Realism variant | `realism_v1` where microclimate / frost-pocket seams matter |
| Runtime probing | **Not re-probed.** No dispatcher probe, no tests, no lint/typecheck/`lat check`, no provider. No probe authorization was exercised. |

Repeat seeds `2` and `3` are required by the contract but were not executed: every claim
here is source-derived or catalog-derived, and seed variation is a runtime property this
audit does not claim.

## Evidence classes used

- **source-verified** — code read in `src/farmbench/**` with its live caller chain.
- **committed-artifact** — shipped catalog JSON / register values.
- **runtime-probed** — none in this audit.
- **historical** — prior `prompt_results/` reports, used only as leads.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The main corn consequence chain is wired
  through public tools and live engine callers: plant work order → planting-date/soil/stand
  factors → persisted `CropStand` → GDD/stage → frost/drown/hail/heat kill gates → daily
  quality product → ET water stress, N stress, pests, rotation and continuous-corn
  penalties → harvest grade/moisture/shatter → stored-lot moisture/grade/mycotoxin →
  `effectiveGradeForLot` at every grain outlet → ledger/NAV. Three consequence gaps remain:
  (1) field corn is absent from the published frost-hardiness table, so its stand-kill
  threshold and frost-harvest gate differ from `corn_early`; (2) storage-pest contamination
  is refused only on the haul path, so spot/direct/donation outlets can consume a
  contaminated lot; (3) a mature never-harvested stand keeps its standing NAV while
  persisted standing shatter approaches a zero-yield harvest, and no corn carry-over
  marker is written.
- **Economic result: Conditionally supported, not runtime-verified.** Corn is a priced,
  saleable catalog crop (220 bu/ac ceiling at 460¢/bu; `src/farmbench/catalog/data/crops/corn.json`).
  Source-derived gross at the ceiling is $1,012/ac; seed at the published 1¢/seed floor is
  $335/ac and 148 lb N/ac at 55¢/lb is $81.40/ac, leaving roughly $595/ac for all other
  costs before the ceiling is even discounted by stress. The ceiling, seed price, N price
  and most corn economics are `estimate/low` provenance, so this proves no profitability,
  only that the crop is priced and not structurally impossible.

## Coverage caveats

- No runtime path was executed. No claim here asserts that a dispatcher path succeeds.
- The full multi-seed and 730-day matrix is source-derived only.
- `lat.md` was read for the domains on the trace (crops, crop operations, tools,
  scheduler, markets, weather, finance, scoring, invariants, precision agronomy,
  environmental systems, season workflows, catalog). UI-only docs (`web-client`,
  `operator-dashboard`) and the livestock/flower/community docs were not re-read in full
  because they do not own any corn settlement symbol used here.
- Findings are ranked by the shared contract's severity (Critical / High / Medium / Low)
  and each carries an exact fix plus paired positive/negative regressions in
  `findings-and-fixes.md`.
