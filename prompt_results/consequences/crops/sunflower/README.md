# Consequence audit — sunflower (`sunflower`)

Scope: the oilseed `sunflower` field crop (2,200 lb/ac at 25¢/lb, `fs25_boosted` pollination, shares Sclerotinia with `dry_bean`, damp oilseed self-heats) with `dry_bean` as the pathogen partner and `corn` as the header/unit comparison. Focus chains: late planting then frost at flowering/seed fill, no hives, missed head-rot protectant, bird damage/shatter, never harvesting, and a damp bin. Ornamental `sunflower_flowers`, hives, bins, machines and buyers are coupling paths only.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Opening scenario | `baseline` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and two-year-rotation items |
| Pollination / head-rot weather seam | `realism_v1` |
| Runtime probing | **Not re-probed.** No tests, lint, typecheck, `lat check`, dispatcher probe or live provider was run (no operator authorization). |
| Seeds 2 and 3 | Not probed; source is seed-deterministic through named RNG streams, so the same code paths apply, but this audit makes no runtime claim for them. |

## Evidence classes

- **source-verified** — read directly in current `src/farmbench/**` and quoted by symbol.
- **committed-artifact** — catalog JSON / grain-handling data committed in the repository.
- **runtime-probed** — none in this audit.
- **historical** — prior `prompt_results/` reports; they are leads only and are never used as current status.

Prior sunflower reports in this folder were consulted only after the source pass. Their findings are reconciled in `findings-and-fixes.md` under "Resolved since prior audit".

## Overall verdict

**Partially functional.**

## Technical-support result

Partially functional. The pound identity is live end to end: the catalog declares `yield_ceiling: 2,200 lb/ac` and `base_price: 25¢/lb`; planting mints a stand with `yieldUnit: 'lb'`; harvest settles an `lb` lot priced in cents per pound; spot, direct and specialty outlets consume the same lot in pounds and convert only genuine bushel math on the published 30 lb/bu basis. Pollination (`fs25_boosted` → sensitivity 0.5 → ±7.5%) has live flowering-tick and harvest callers, Sclerotinia is a shared dry-bean/sunflower pest profile with a timed protectant grade, bird/shatter/moisture exposure reaches the lot, and oilseed self-heating has a dedicated Night loss.

The gaps are real but bounded: a pounds-denominated oilseed lot cannot be mechanically dried (Gate 7), bushel-bin capacity readers count a pound lot's pounds as bushels (SF-1b), harvest pollination is read on the harvest day rather than the flowering window the stand persisted, the catalog's "seed fill" water peak is not wired into the Ky table, sunflower has no deadline-bearing Sclerotinia spray-window alert even though harvest prices the dry-bean window, unharvested sunflower writes no carry-over marker, and futures priced for sunflower use the per-pound quote as a per-bushel price.

## Economic result

Not demonstrated. The mechanism-level economics are source-verified: at the catalog ceiling a full stand is 2,200 lb/ac × 25¢ = 55,000¢/acre gross before stress; pollination moves that ±7.5% (±4,125¢/acre); the specialty-oil programme adds 120¢/bu ÷ 30 lb/bu = 4¢/lb (16% of the base price) when identity gates pass; a harvest without an open buyer contract takes the published 0.8 fallback (44,000¢/acre at ceiling); US No. 2 grade costs 2%, US No. 3 5%, sample 15%, heat damage 30%; bird exposure costs up to 30% of quantity. A Jun 15 planting is 26 days past the slope optimum (0.5%/day) and past the Jan-DOY 165 final planting date (0.7 void factor). No 365-day budget was executed, so no profitability claim is made; the no-drying trap and the 0.8 fallback are the main loss paths.

## Coverage caveats

- No runtime probe: every dynamic claim is source-derived or committed-artifact. A source-derived calculation can prove a unit/window gap, not that a dispatcher call succeeds.
- `lat.md` evidence base: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crops.md`, `crop-operations.md`, `scheduler.md`, `weather.md`, `precision-agronomy.md`, `marketing-channels.md`, `invariants.md` and `state-seams.md` were read in full; every other top-level `lat.md` document was indexed by heading and searched for `sunflower`/`oilseed`/`pollinat`/`Sclerotinia`; peripheral documents (e.g. `web-client.md`, `providers.md`) were not read line-by-line because they cannot change a crop consequence verdict.
- Hived-vs-unhived, dry-bean-predecessor and pounds-vs-bushel comparisons are source-derived, not executed.
- The opening baseline is a source-derived configuration (a field planted in the optimal window with hive/seed inventory), not an executed run: no probe was authorized.
