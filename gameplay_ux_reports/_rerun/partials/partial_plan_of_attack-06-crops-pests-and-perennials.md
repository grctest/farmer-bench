# Partial plan of attack - Crops, pests, weeds and perennials

> Scope: the 34 partially-supported reports grouped because they share the field card, the Crop/Pest desks, the planting and harvest dialogs, the Perennial desk and the pest-attribution surfaces. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open in this area**: No area report is below Partially supported. The crop-protection label catalog and the remaining Phase 2/3 `[L]` items (resistance program view, perennial block workspace) are still open.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every report here is a decision about one field, one block or one lot: plant it, protect it, harvest it, store it, sell it. The same five surfaces carry all of them - the selected-entity field card, the Crop desk planner, the Pest desk drawer, the generic `ActionDialog` preview and the harvest/storage lot card - so one honest projection layer (pressure, window, moisture band, rotation effect, grade reason) unlocks most of the group at once.

## Reports covered (34)

- crops (17): plan-prompt/crops-01-corn.md, plan-prompt/crops-02-corn-early.md, plan-prompt/crops-03-soybean.md, plan-prompt/crops-04-winter-wheat.md, plan-prompt/crops-05-oats.md, plan-prompt/crops-06-sorghum.md, plan-prompt/crops-07-sunflower.md, plan-prompt/crops-08-canola.md, plan-prompt/crops-10-dry-bean.md, plan-prompt/crops-11-barley.md, plan-prompt/crops-12-potato.md, plan-prompt/crops-13-sugar-beet.md, plan-prompt/crops-14-alfalfa.md, plan-prompt/crops-15-cover-mix.md, plan-prompt/crops-16-cut-flowers.md, plan-prompt/crops-17-ornamental-sunflower.md, plan-prompt/crops-18-corn-soybean-rotation-seam.md
- perennials (5): plan-prompt/perennial-01-apple-orchard.md, plan-prompt/perennial-02-vineyard-grape.md, plan-prompt/perennial-03-peach-orchard.md, plan-prompt/perennial-04-cherry-orchard.md, plan-prompt/perennial-05-strawberry-planting.md
- pests (9): plan-prompt/pest-01-corn-rootworm.md, plan-prompt/pest-02-soybean-aphid.md, plan-prompt/pest-03-gray-leaf-spot.md, plan-prompt/pest-04-white-mould.md, plan-prompt/pest-05-fusarium-head-blight.md, plan-prompt/pest-06-potato-late-blight.md, plan-prompt/pest-07-potato-provisional-diseases.md, plan-prompt/pest-08-waterhemp.md, plan-prompt/pest-09-dry-bean-sclerotinia.md
- weeds (3): plan-prompt/weed-01-weed-seedbank.md, plan-prompt/weed-02-herbicide-carryover.md, plan-prompt/weed-03-weed-resistance.md

## Shared gaps

- **The engine's decision data is published but unread.** `pestPressure` and `sprayResistance` sit on every field observation (`observe.ts:869-918`) and no `src/_astro` component consumes them; the field desk hint cap of two per group can even spend the pest group on `profileId`/`profileName` (pest-01, pest-02, pest-03, pest-06, weed-03). The player sees a problem only after scouting and reading the Inbox.
- **The scout's economics die in the tool result.** `scout_field` returns degree days, threshold, wetness, economic threshold, treatment cost, net benefit and advice (`field-work-advisory.ts:116-288`), but the outcome banner shows a headline and the rest is flattened `details` (`outcome-banner.tsx:242-258`, `preview-details.ts:17-63`). No report in the group can show `$/acre × efficacy × max loss` beside wait (pest-01, pest-04, pest-09).
- **Two different numbers answer "is this a problem?"** The profile's flat `actionThreshold` in the chip tooltip and the scout's dynamic `economicThreshold` are never reconciled, and the threshold notch is usually missing because `treatment` is nested and dropped by record projection (`records.ts:149-165`) (pest-01, pest-02, pest-05).
- **Harvest readiness is one hard-coded 15% moisture gate** (`crop-plan.ts:338-344`) for corn, soybean, oats, sorghum, sunflower, canola, dry bean, barley, potato and sugar beet, while `grain-handling.json` already carries each crop's market band, storage band and severe gate (crops-01, crops-05, crops-10, crops-12, crops-13).
- **Rotation effects are a phrase and a factor, never a story.** The chip's acceptance factor and the season's `refinedRotationQualityFactor` are different models, the legume N credit lives only in settlement payloads, and shared pathogen hosts are invisible (crops-03, crops-08, crops-17, crops-18).
- **The planting confirm hides what the engine already returns.** `plantingWindow`, `rankedVarieties`, `settlementRisk` and `rotationInterval` (`registry-work-order-planting.ts:1697-1720`) appear as a generic preview ticket; the soil-temperature gate is prose, the insurance deadline absent and the carryover gate met only after the form is filled (crops-01, crops-02, crops-04, weed-02).
- **Perennial blocks are records without identity or economics.** The nested `perennialBlock` has no id, so two blocks collapse into `perennialBlock:apple`; chill accrual, acres and NAV are not projected, and the desk's window/vintage panels read keys the record never carries (perennial-01, perennial-02, perennial-04).
- **"Provisional" is typography, not status.** A muted suffix and a max-loss tooltip with no no-settlement statement, and a scout that still prices a treatment for a disease that will never settle (pest-07, pest-06 precedence, pest-09 efficacy).
- **The storage and unit story is boolean.** Bin strips show heating badges with no trend or aeration (crops-01, crops-05, crops-07, crops-08), and lots carry units or test bases the lot card never names - pounds not bushels for sunflower, tonnes for beet, tubers not grain moisture (crops-07, crops-12, crops-13).
- **Specialty crops have no verbs.** Cut, Grade, Cool, Cull, vine-kill, defoliation, graze-cover and cover planting are engine actions with no catalog entry or guided flow (crops-12, crops-13, crops-15, crops-16, crops-17).
- **Figures arrive without band words or units.** Protein, sugar, tare, test weight and grade letters are settled numbers with no band ("malting 9-12.5%", "Low / Watch / Elevated / High" DON) and no cents formatting; alerts leak raw `180000c` (crops-11, crops-13, pest-05, perennial-01).
- **The lesson is missing where the mistake happens.** No pre-plant rotation effect, no pre-spray resistance or tank-mix warning, no under-dose label maximum, and no "treated does not mean safe" copy - the warning lives in the triage wizard while the player books from the desk (weed-03, crops-18, pest-04).
- **Nothing teaches the group.** The tutorial chain has no cover, orchard, pest or weed objective and `hints.ts` has no perennial hint, so a student meets perennials, flowers and covers only by wandering into a desk (crops-15, crops-16, perennial-01..05, weed-01).

## Shared foundations (build once)

- **Field risk strip** on `selected-entity.tsx` / field card: a row of problem chips (pest pressure bar + threshold notch, stage window, frost, flowering countdown, rotation penalty, weed band, residue), each opening one drawer. Fed by `pestPressure`, `sprayResistance`, `FieldHistoryView` and the crop handling profile. Serves every pest and weed report and most crop reports.
- **Crop protection drawer** over `pest-desk.tsx`: one shell with Decide / Compare / Review, authority labels on every number ("advisory", "scout", "settled"), the efficacy-honesty line, the resistance meter fed by the persisted factor, and a window strip. Serves pest-01..09 and weed-03.
- **Crop handling profile** (`grain-handling.json` -> `crop-plan.ts`): market band, storage band, severe gate, drying ceiling and test basis per crop, consumed by the harvest panel, the bin card and the grade card. Serves crops-01..13.
- **Planting confirm preview** (`crop-season-wizard.tsx` + `season-plan.ts`): window ribbon with insurance marker, 10 °C gauge, variety table, cost split, rotation effect and plant-back row, all labelled `estimate` except the settled seed cost. Serves crops-01..06, crops-18 and weed-02.
- **Perennial hub** (`perennial-desk.tsx` + `perennial-plan.ts`): one card per block keyed by field id, with age timeline, chill meter, crop-load dial, NAV beside resale, training comparison, window calendar and a bearing-gated harvest. Serves perennial-01..05.
- **Weed screen** (`pest-plan.ts` + `field-pass-planner.tsx`): seedbank meter, scout ladder table, pass history, forecast with assumptions, and a plant-back dialog shared with the planting preview. Serves weed-01..03 and pest-08.
- **Lot truth card** (`crop-desk.tsx` lot row + `storage-desk.tsx`): unit and test basis named, grade as a ladder with defect reasons, moisture/temperature trend, spoilage clock, per-lot actions (test, store, sell) and channel gates - the one surface that turns settled values into explanations. Serves crops-10..13, crops-16, pest-05, pest-06, pest-09 and perennial-05.

## Plan of attack

- **Phase 1 - field risk and protection (P0):**
  - `[L]` Field risk strip + crop protection drawer shell (Decide / Compare / Review) consuming `pestPressure`/`sprayResistance`, with the economic-versus-action threshold explained and the spray-vs-release-vs-wait compare; the same chip row carries the pollination chip and the bee-hazard line before any spray confirm - serves: pest-01, pest-02, pest-03, pest-04, pest-05, pest-06, pest-07, pest-09, weed-03 (9).
  - `[M]` Harvest readiness panel driven by the crop handling profile: moisture gauge with market/storage/severe bands, drydown forecast, header match, shrink and drying cost before the combine is booked - serves: crops-01, crops-02, crops-05, crops-06, crops-07, crops-08, crops-10, crops-11, crops-12, crops-13 (10).
  - `[M]` Planting confirm preview: window ribbon + insurance marker, 10 °C gauge, variety/cost table, rotation effect and plant-back gate inline - serves: crops-01, crops-02, crops-04, crops-06, crops-18, weed-02 (6).
  - `[M]` Rotation timeline + ledger in the Crop desk: per-year rows with yield, applied penalty in bushels and dollars, legume N credit and host-group reason; one labelled model, not two - serves: crops-03, crops-08, crops-10, crops-17, crops-18 (5).
  - `[L]` Perennial hub and block card: field-keyed identity, age timeline, chill meter, crop-load dial with the engine's 65% target, NAV versus resale, training comparison, window calendar and a harvest row disabled with "first fruit in year N" - serves: perennial-01, perennial-02, perennial-03, perennial-04, perennial-05 (5).
  - `[M]` Weed screen + carryover: seedbank meter, ladder table, forecast lines, pass history, residue meter on the field card and a plant-back dialog; fix the dead `plantBackWindow` chip - serves: weed-01, weed-02, weed-03, pest-08 (4).

- **Phase 2 - crop depth and lot truth (P1):**
  - `[M]` Harvest grade-reason card: defect attribution (bruise, stone, blight, DON, splits, germination, protein band, test weight) as a ladder with band words, beside the settled grade - serves: crops-10, crops-11, crops-12, crops-13, pest-05, pest-06, pest-09, perennial-05 (8).
  - `[M]` Crop guide hero card + per-crop empty state: season ribbon, likes/struggles chips, "what can go wrong" linking to the scout, plus a "why rotate?" first-field walkthrough and glossary anchors - serves: crops-01, crops-02, crops-03, crops-04, crops-05, crops-06, crops-07, crops-08, crops-10, crops-11, crops-12, crops-13, crops-16, crops-17 (14).
  - `[M]` Nitrogen planner drawer: split timeline, soil-supply bar, leaching warning, cost per pound and projected protein/legume credit - serves: crops-01, crops-08, crops-10, crops-11 (4).
  - `[M]` Bin and dryer workspace: one card per bin with moisture trend, temperature, wet-hours, spoilage clock and aeration; the dryer as a batch queue with the 35 °C ceiling and fuel/cost preview - serves: crops-01, crops-05, crops-07, crops-08, crops-10, crops-12 (6).
  - `[M]` Forage card: stand age and cuts, Cut -> Cure -> Bale sequence with the windrow moisture card, per-lot test/store/sell, and a red wet-baling confirmation naming combustion risk; reconcile the cover-mix bale path - serves: crops-14, crops-15 (2).
  - `[M]` Flower pipeline: bloom-cycle card ("Cut 1 of 4"), grade ladder A/B/C/cull with reasons, cooler card with freshness shelves, and Cool as a guided chore - serves: crops-16, crops-17 (2).
  - `[M]` Machine-gate card with a hire option, vine-kill/defoliation verbs and the plow-obligation card - serves: crops-12, crops-13 (2).
  - `[M]` Channel and contract gate card: per-crop channel notes (malting protein/germination/DON gates, oil-contract isolation, beet coop premium vs spot, feed fallback), each gate met/unmet with the reason sentence - serves: crops-04, crops-08, crops-10, crops-11, crops-13 (5).

- **Phase 3 - review and long tail (P2):**
  - `[M]` Season recap crop lines and a two-cycle rotation comparator: penalty paid, N fixed/removed, hive payoff and the same rotation over two cycles - serves: crops-03, crops-08, crops-17, crops-18 (4).
  - `[S]` AI cockpit pest trace + watch controls: pressure/cost/spray-day timeline per decision, alert subscriptions and automation guards ("never spray above X% beneficial suppression") - serves: pest-01, pest-02, pest-03, pest-04, pest-05, pest-06, pest-09 (7).

## Core dependencies

- Chill accrual, per-block acres and NAV/resale must be projected from `perennial-blocks.ts`/`chill-photoperiod.ts` before the perennial meters and value lines are honest; until then the card says "not reported" with a reason.
- `plant_field` preview must carry `plantingWindow`, `rankedVarieties`, `settlementRisk` and `rotationInterval` as structured fields instead of a free-form details bag; the insurance final-planting day needs a catalog/session projection.
- Harvest moisture, loss and drying helpers exist; they need an explicit `estimate` projection with the crop handling profile. `DryerAssetView` and `StorageDeskView` need wet-hours and cure fields for the bin card.
- `FieldHistoryView` needs per-season applied factors, N credit/debit and pathogen host-group reasons; the two penalty models must be labelled or unified in the engine.
- Perennial blocks need a field id, the crop-load band must be settled against the engine (the prompt's 90-165% numbers exceed the engine's 100 cap - the UI teaches the engine's target, never the prompt's), and provisional fruit-lot flags must reach `FruitLot`.
- Flower enterprise fields (`labourCents`, `coolerCents`, `packingCents`, `cullLossCents`) and the forage `ForageFieldRecord` are dropped in the protocol today; add them before the cards promise a margin or a curing forecast.
- Herbicide carryover must be published on the field observation and the wait derived per crop; organic-matter decay needs a visible input.
- Lot units must settle through one formatter before the grade card and the coop delivery screen are trustworthy: beet settles in tonnes but its delivery capacity is summed as bushels (`community.ts:625-650`), sunflower prices in ¢/lb, and potato is harvested at 75-80% moisture.
- Provisional pest profiles need a no-settlement flag carried through the scout advisory (threshold, economic threshold, treatment cost) so a priced treatment can never imply a loss that will not settle.
- The cover-mix forage path - baling a cover stand into a sellable hay lot (`forage.ts:104-109`, `1048`) - must be decided in the engine, blocked or explained, before the cover card promises "no sale path".

## Quick wins

- `[S]` Project `pestPressure`/`sprayResistance` onto the field card chip and stop spending the hint cap on profile ids - visibly improves all 9 pest reports.
- `[S]` Fix perennial block identity: key nested block records by field id so two orchards stop collapsing into one card (perennial-01..05).
- `[S]` Repair or remove the dead plant-back chip and format the payback alert in dollars, not raw cents (weed-02, perennial-01, perennial-04).
- `[S]` Align the crop-load copy and chip tooltips with the engine target so a student is never taught a band the engine rejects (perennial-01..05).

## Exit criteria

- Re-run the group's 34 prompts; each verdict stays the same or improves, and regenerate the ledger with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- No pest card shows a threshold, efficacy or stake without its authority label; no `provisional` profile offers a treatment as if its loss will settle.
- Every crop's harvest panel shows its own moisture band and severe gate, and every lot's grade opens a reason ladder with band words.
- Two blocks of the same crop in two fields render as two distinct cards with their own age, chill and value lines.
