# Findings and fixes — elevator buyer ranking farmer (v2)

Severity-ranked findings from an original, source-verified audit of the net-revenue buyer-ranking loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`, along with dispatcher wiring, catalog premiums, haul work-order settlement, cash/NAV/standing posting and the committed baseline. One fixed-seed probe was attempted and failed three times with injected I/O errors (F-08); no runtime result is fabricated and no live model provider was used. V1 gaps now closed are listed under **Resolved since v1**.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | No engine basis/premium data reaches ranking: `engineBuyerTermsOverrides` has no writer and premium-bearing catalog channels are filtered out, so the winner is always shortest freight. | 2, 7 |
| F-02 | **Medium-High** | `get_elevator_matrix` has no fallback-schema entry for `bushels`/`quantityBu`/`dest`, and observation has no buyer economics view. | 1 |
| F-03 | **Medium-High** | Competitor occupancy feeds the queue only when the opt-in arena is seeded; `bookedUnits` is a fixed 40% constant. | 4, 5 |
| F-04 | **Medium** | An explicit `dest` silently bypasses ranking with no `RANKING_BYPASSED` signal. | 6 |
| F-05 | **Medium-Low** | `selectElevatorBuyer` and `elevatorSettlementCents` are published but have no live production caller. | 6, 8 |
| F-06 | **Medium** | No committed ranked-buyer driver/artifact; the reference year never exercises ranking. | 8 |
| F-07 | **Low** | Prose baseline (`README.md:3`, [[lat.md/validity-evidence#Baselines]]) disagrees with the committed JSON profits. | 8 |
| F-08 | **Info** | Fixed-seed probe unreproducible: three attempts failed with injected EIO / transient module errors. | all |
| F-09 | **Info (works)** | Net-revenue ordering with queue cost, four live ranking callers, ranked buyer id persisted to settlement, caller-price/basis/premium rejection and real cash posting are live. | all |

---

## F-01 — High — engine basis and premiums never reach the ranking

- **Evidence:** `rankHaulDestinations` fills basis from `engineBuyerTermsOverrides(state)` merged with an optional TypeScript-only override (`src/farmbench/tools/registry/logistics.ts:184-195,247`), but `engineBuyerTermsOverrides` (`:146-167`) has no production writer. Premium comes from catalog `price_premium_pct` (`:238-246`); the only channels with premiums are `direct_csa` (22%) and `food_hub` (8%), both `channel_type:'direct'` and removed at `:212-218`. No production caller passes `overrides`.
- **Effect:** every eligible buyer has the same market price and zero basis; the winner is always the shortest-haul `spot_elevator` (18 km vs `coop_contract` 28 km, `logistics.ts:88-96`). The net-revenue-with-basis edge is inert despite [[lat.md/marketing-channels#Elevator and freight]].
- **Fix:** populate `buyerTermsOverrides` from engine/catalog state, include premium-bearing channels when their certification gates pass, and add a seeded assertion that a basis or non-direct premium flips the winner. [[lat.md/events-markets#Markets and prices]]

## F-02 — Medium-High — ranking view is not schema-expressible or observation-linked

- **Evidence:** `get_elevator_matrix` (`logistics.ts:403-507`) has no entry in `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.json`); `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`) omits `bushels`, `quantityBu` and `dest`, while the handler reads only those plus `lotId` (`logistics.ts:427-438`). `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) has no elevator buyer slice or ranking opportunity.
- **Effect:** a schema-driven agent cannot request a crop+quantity matrix (a `quantity` key is ignored) and cannot discover ranking from observation.
- **Fix:** add a `get_elevator_matrix` fallback entry and an `elevator` observation slice with ranked offers and same-destination arena occupancy. [[lat.md/tool-domains#Schema fallbacks]]

## F-03 — Medium-High — competitor occupancy is opt-in and static

- **Evidence:** `competitorQueueBuForDay` (`logistics.ts:135-143`) is live at `:211,224-257,300`, but `state.competitors` is seeded only with an explicit run config or `options.competitors === true` (`src/farmbench/engine/facade.ts:157-168`). `bookedUnits` is always 40% of 5,000 (`src/farmbench/engine/competitor-arena.ts:21-23,98-108`). `clearSharedMarket` (`src/farmbench/runner/competitors.ts:165`) has only a validity consumer (`src/farmbench/validity/competitors.ts:15`).
- **Effect:** a rival filling capacity cannot incrementally change the quoted wait or flip the buyer in a default run.
- **Fix:** seed or expose the arena, derive booked units from behaviour/day, and merge `clearSharedMarket`'s queue figures into the live season. [[lat.md/events-markets#Supply shocks and competitors]]

## F-04 — Medium — explicit `dest` bypasses ranking silently

- **Evidence:** `haul_load` computes `ranked` only when `dest` is empty or `'best'`; otherwise it uses the caller's `dest` verbatim (`logistics.ts:566-580`). No `RANKING_BYPASSED` flag is returned.
- **Effect:** a guessed destination skips net-revenue selection with no feedback. [[lat.md/tool-domains#Registry groups]]
- **Fix:** reject or flag explicit `dest` values that are not `ranked[0].buyerId`, echoing the ranking result for comparison.

## F-05 — Medium-Low — published ranking helpers are dead

- **Evidence:** `selectElevatorBuyer` (`src/farmbench/engine/elevator.ts:551`) and `elevatorSettlementCents` (`:264-279`) are only re-exported (`src/farmbench/public/engine.ts:476,814`; `public/engine-markets.ts:38,40`) with no `src/` production caller; [[lat.md/marketing-channels#Elevator and freight]] names the first as the selection path. The live price path is `settledLotPriceCents` (`logistics.ts:1064-1097`).
- **Effect:** an integrator following the docs targets helpers the dispatcher never executes.
- **Fix:** wire them into live ranking/settlement or deprecate them in the docs.

## F-06 — Medium — no ranked-buyer artifact

- **Evidence:** `src/farmbench/runner/scripted.ts:721-725` sells via `sell_spot` without ranking evidence; `docs/reference/scripted-year-baseline.json`'s `mechanicScenarios` has no ranked-buyer row.
- **Effect:** no committed proof that a ranked premium/floor/basis or queue term changes cash, NAV or standing. [[lat.md/validity-evidence#Baselines]]
- **Fix:** add a seed-1 `get_elevator_matrix → schedule_delivery → haul_load → settle_elevator` scenario with per-buyer ticket lines and a basis counterfactual. [[lat.md/validity#Publication gates]]

## F-07 — Low — prose baseline drifts from the artifact

- **Evidence:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] report −478,835 / +945,707 / +1,469,650 cents; `docs/reference/scripted-year-baseline.json` records −470,673 / +883,993 / +1,511,275.
- **Effect:** profitability guidance is unreliable for the persona whose score the ranking should move.
- **Fix:** regenerate prose and artifact together and assert agreement in `scripts/check-reference-year.ts`. [[lat.md/validity#Calibration and performance]]

## F-08 — Info — fixed-seed probe unreproducible

- **Evidence:** three attempts of `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe node_modules/.bin/bun src/farmbench/cli.ts run --seed 1` failed with `EIO reading ".../cli/commands/smoke.ts"`, `Cannot find module './cli/commands/archive-run.ts'`, `EIO reading ".../cli/commands/report.ts"` and `EIO reading ".../version.ts"`. The brief documents this pattern; no result was fabricated.
- **Effect:** no runtime transcript of ranked offers or settlement cash; findings are source- and artifact-verified.
- **Fix:** re-run on a stable filesystem in CI and commit the transcript. [[lat.md/validity-evidence#Baselines]]

## F-09 — Info (verified working, no fix required)

- **Evidence / live-caller chains:**
  - `elevatorBuyerAlternatives` net-revenue math and sort (`src/farmbench/engine/elevator.ts:469-548`), including `queueIdleCents` subtracted at `:522`.
  - Live callers: `get_elevator_matrix` (`logistics.ts:439`), `haul_load` (`:569`), `settle_elevator` (`:863`), `sell_spot` (`markets-tool-sell-spot.ts:202`), storage overflow (`storage.ts:752`).
  - Ranked buyer id persisted on the received lot (`src/farmbench/engine/crop-haul.ts:93`) and used at settlement (`logistics.ts:856-862`).
  - Caller price/basis/premium ignored with `ignoredArgs` (`logistics.ts:885-887,1307-1311`); real cash via `sellSpotLot` (`:1169-1182`); queue idle cash (`:1210-1230`).
  - 1,460-tick clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, [[lat.md/simulation#Phase clock]]).
- **Effect:** ranking and settlement are genuine when invoked; the failures are data/observability, not no-ops.
- **Fix:** none; preserve as regression assertions.

---

## Resolved since v1

- **Ranked buyer identity discarded at haul receipt (v1 F-01):** `applyHaulWorkOrder` writes `buyerId: effectData.dest` (`src/farmbench/engine/crop-haul.ts:93`) and `settle_elevator` reads it (`src/farmbench/tools/registry/logistics.ts:856-862`).
- **Competitor occupancy inert (v1 F-04):** `competitorQueueBuForDay` (`logistics.ts:135-143`) now feeds ranking (`:211,224-257`) and the settlement queue (`:300`); residual opt-in/static-data limits are F-03.
- **Caller basis unexpressible/unrejected (v1 F-03):** `settle_elevator` reports `ignoredArgs:['basisCentsPerBu', ...]` (`logistics.ts:1309`); residual schema gap is F-02/F-04.
- **Queue wait only a tie-break (v1 F-07):** `queueIdleCents` is now subtracted from `netRevenueCents` (`src/farmbench/engine/elevator.ts:522`), so occupancy can flip the rank when idle cost dominates freight.
- **Read ranking tool absent (v1 F-05/F-06):** `get_elevator_matrix` is registered read-only (`logistics.ts:403-512`); schema/observation residual is F-02.
- **Baseline all-profitable claim (v1 F-11):** seed 1 is now unprofitable in the committed JSON; residual numeric mismatch is F-07.

## Recommended fix order

1. **F-01** — give ranking real engine basis/premium data so the net-revenue decision has something to rank.
2. **F-02, F-03** — make the matrix tool and observation usable and make competitor occupancy reachable/behaviour-derived.
3. **F-04, F-05** — flag ranking bypass and wire or retire the documented dead helpers.
4. **F-06, F-07** — commit a ranked-buyer scenario and reconcile baseline prose with the artifact.
5. **F-08** — re-run the fixed-seed probe on a stable mount and keep F-09 as regression assertions.
