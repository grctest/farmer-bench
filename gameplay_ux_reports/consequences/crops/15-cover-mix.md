# Cover mix - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/15-cover-mix.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crops desk already carries a cover-mix credit row (biomass, projected service credit, spring termination window) and the journal carries the intercrop alerts, but the seeding window, seed mix, GDD progress, termination deadline and seed-set risk, seedbank trend, follower preview and the no-sale explanation that carry this prompt's stewardship story are absent from every mode.

## What the prompt asks for

- Baseline in one place: field and intercrop id, the 70/16/7 lb/ac rye-clover-radish mix, biomass and GDD toward 750 at 0/25 °C, seedbed state, follower field, service-credit watermark and opening NAV.
- Name the trigger in the player's words: seeded before Sep 1 or after Oct 5, never terminated, terminated after seed set, grazed before biomass exists, residue removed, or an attempted sale.
- Feel the first effect: the intercrop state, biomass, residue, `weedSeedbank`, soil nitrogen and the work order.
- Watch it compound: lost nitrogen credit, rye seed set, weed pressure, a delayed follower planting and a lost service credit.
- See it spread: weed escape through `advanceWeedSeedbank` into the follower field, lost nitrogen and quality into the next crop, shared labour and equipment contention.
- Find it again after the year boundary: an unterminated stand, the seedbank, residue, lost credit and watermark.
- Act on the first warning - biomass, termination deadline, seed-set risk, frost - with the enabling tool before the window closes.
- Recover at a real cost: late termination, mowing, grazing, residue management or re-seed.
- Honour the no-sale rule: no price, no lot, no donation cash; the only economics are the service credit, nitrogen credit, +2% quality and -0.05 weed pressure, posted once.
- Reconcile seed, interseeding and termination labour, service credit, follower effects and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cover card: species mix, biomass, GDD/750, seeded day, termination deadline, frost, seed-set | partial | no | no | Only the credit row `field-pass-planner.tsx:173-199` reading `field-ops-plan.ts:177-217`; `coverMix` projection `observe-views.ts:2844-2862` has no GDD or seed-set |
| Seeding window Sep 1-Oct 5 and the 70/16/7 mix | no | no | no | Catalog only: `cover_mix.json` `planting.window`, `seed_rates`; no UI reads them |
| Interseed action | no | yes | no | `plant_intercrop` exists as a tool `intercropping.ts:22-44` but has no entry in the Guided catalog `action-catalog.ts:42-949` |
| Terminate action | partial | yes | no | Guided `terminate_crop` `action-catalog.ts:144-152`; `terminate_intercrop` tool `intercropping.ts:86-130` |
| Graze action with biomass gate | no | partial | no | `graze_cover_crop` tool `intercropping.ts:46-84`, floor 800 kg/ha `intercropping.ts:102,329-338`; no Guided action |
| Service credit card with watermark | partial | no | no | Projected credit `observe-views.ts:2851-2854`; posted watermark `crop-operations.ts:1508-1556` is never projected |
| Seedbank panel and trend | no | no | no | Seedbank is persisted `crop-operations.ts:1500-1505`; the UI only gets a pressure band `observe-views.ts:2940-2971` read by `field-ops-plan.ts:104-175` |
| Follower preview: N, quality, weed effects | no | no | no | No projection publishes follower effects; the N credit is `intercropping.ts:459` and `crop-operations.ts:1385-1470` |
| No-sale panel with no price and no Sell | no | no | no | `cover_mix` has `base_price: null` (`cover_mix.json`), so the absence is implicit and unexplained |
| Warnings before the window closes | partial | no | no | Intercrop alerts enter `context.alerts` `intercropping.ts:515-568`, `observe-views.ts:4402`; the Alerts tab shows ten generic lines `journal-panel.tsx:346-362` |
| Rotation hint for the next crop | partial | no | no | `covermix` is a legume in the hint set `crop-plan.ts:190,216-247`; rendered `crop-desk.tsx:1031-1038` |
| Reconcile the credit and ledger once | partial | no | no | Ledger lines exist (`crop-operations.ts:1520-1550`) but only in the Finance desk, not beside the cover |

## Gaps

- The cover-mix row is one line inside the stone and weed pass planner (`crop-desk.tsx:1076-1089`), not a cover card: it shows biomass and the credit but not the stage bands, GDD fraction, seeded day or the frost/seed-set state that `coverMixStageForStand` already computes (`phenology.ts:551-560`).
- The termination window shown is the projection's spring day 60-151 (`observe-views.ts:2855-2859`), while the catalog's planting window is Sep 1-Oct 5 (`cover_mix.json`); the only hard gate in the engine is the 30-day minimum age on the companion intercrop path (`intercropping.ts:93,450-451`). A student sees a calendar window that no rule actually enforces.
- No surface names the seed mix or its rates. The catalog's 70 lb/ac rye, 16 clover and 7 radish (`cover_mix.json`) and the engine's `INTERCROP_PROFILES.cover_mix` (`intercropping.ts:77-85`) are invisible.
- The service credit appears as a number with no watermark, so the once-per-field-year rule (`crop-operations.ts:1484-1556`) is unreadable; a player cannot tell earned from already-posted from lost.
- Intercrop alerts arrive only in the global Alerts tab, which shows the first ten priority-sorted alerts (`journal-panel.tsx:346-362`), with no cover-specific grouping, no deadline, and no enabling-tool button.
- The graze floor (800 kg/ha, `intercropping.ts:102`) and the no-herd refusal are only visible after opening the Manual tool; no Guided sheet shows the gate before commitment.
- Weed seedbank is deliberately published as a band, never the raw value (`observe-views.ts:2956-2958`), but no cover-specific panel reads it, so the rye seed-set contribution is never named.
- The follower-field effect is the emotional payoff of the prompt and nothing in the dashboard shows it; `rotationHint` only says "legume N credit possible" (`crop-plan.ts:243-246`).
- The no-sale rule is unstated: because `cover_mix` has no base price and no sell action, the player simply finds nothing and cannot tell whether that is a bug, a missing unlock, or the design.
- There is no cover empty state: with no cover stand the planner prints "No cover-mix stand reported." (`field-pass-planner.tsx:245-255`) and offers nothing to do next.

## Proposed UX

- **Entry:** Crops desk -> Cover mix row -> Cover sheet (one sheet per field with a cover stand or an intercrop). The desk keeps its one-line credit summary and gains a stage chip and a days-to-deadline countdown.
- **Cover header:** species chips `rye 70 lb/ac`, `clover 16`, `radish 7`; biomass `1,850 kg/ha`; GDD `420 / 750`; seeded day; termination deadline with days left; frost chip; seed-set flag. All units shown, all values from the projection.
- **Service card:** projected `$X,XXX` at this field's acres, a watermark line ("posted year 2 - not payable again this field-year"), and one of three states: earned, reduced (late or thin stand), lost. The credit is labelled as a projection until posted, then `Posted`.
- **Seedbank panel:** the weed-pressure band plus a trend arrow and one sentence naming the contribution ("rye went to seed: pressure up"). No raw number, matching the engine's band-only publication.
- **Follower preview:** the next crop's inherited N, the quality note and the weed-pressure direction, each marked `at risk` while the stand is unterminated. Values the engine does not publish stay "not reported" rather than estimated.
- **No-sale panel:** "This crop is not sold. Its value is the soil service credit and the next crop." No price, no Sell button, no buyer.
- **Decision sheet (Terminate):** timing line, biomass, expected N credit, residue, seedbank effect and the service-credit state, plus a `Estimate` badge on the unposted credit; the confirm button reads `Terminate cover`.
- **Graze sheet:** biomass against the 800 kg/ha floor, herd picker, feed value, and a plain refusal ("below the graze floor - wait for regrowth") that keeps the field selected.
- **Empty state:** "No cover yet. Interseed between Sep 1 and Oct 5; terminate before the rye sets seed." with the two enabling actions.
- **Primary flow:** Crops desk shows "cover on F-3 · 55 days to deadline" -> open the sheet -> see the seedbank trend and follower preview -> terminate before heading -> service credit posts on the season summary -> the follower card shows the richer next crop.

## Data and server needs

- Extend the `coverMix` field projection (`observe-views.ts:2844-2862`) with `gddFraction`, seeded day, mix components, seed-set flag, and `serviceCreditPostedYearIndex`; the frontend reader (`field-ops-plan.ts:177-217`) already proves the shape is easy to consume.
- Project the existing `get_intercrop_status` payload - `ageDays`, `forageKgHa`, `nitrogenCreditKgHa`, `restDays`, `parasiteLoad`, `minimumTerminationAgeDays`, `terminationEligible`, `qualityFactor` - into `TurnContext` (`intercropping.ts:132-192`); none of it reaches the desk today.
- Add a follower-effect projection from the termination settlement (`crop-operations.ts:1484-1556`): N banked, residue, seedbank factor and the posted credit, so the preview is engine-derived rather than a UI estimate.
- Expose the seed mix and the Sep 1-Oct 5 window from the catalog row (`cover_mix.json`) through the field projection, not a hard-coded frontend constant.
- Reuse `weedStage`/`weedPressure` (`observe-views.ts:2940-2971`) for the seedbank band; do not expose the raw seedbank.
- Keep the graze floor, termination rules and the no-sale guard engine/catalog truth; the UI only names them.

## Accessibility

- Keyboard path: Crops desk -> cover row -> sheet -> Terminate or Graze -> Review -> confirm; Escape returns to the row with the field still selected.
- Biomass, GDD, lb/ac, kg/ha and cents are `tabular-nums` with units, and the seed mix reads as text, never as a colour-coded pie.
- Seed-set risk and frost are icon plus words, never colour alone; the frost chip does not flash.
- Reduced motion: the biomass bar jumps to its final width, and the service-credit line appears in full; sound is opt-in and never the only channel.
- First-use tooltips for interseed, termination, seedbank and service credit, reusing the glossary's plain definitions (`glossary.ts:64-69`).

## Player mental model and learnability

- **Prerequisites:** a cover crop feeds the soil and suppresses weeds, and it must be terminated before it competes with the next cash crop.
- **Likely misconception:** "a cover crop is a free field." The card must show the seed, labour and termination cost, and that an unterminated cover delays the follower.
- **First success:** terminating at a healthy biomass and watching the follower preview gain nitrogen and a quality note.
- **Teaching order:** interseed -> biomass -> terminate -> seedbank -> follower effects -> grazing.
- **Safe practice:** the practice field; the seed-set consequence is previewed in the termination sheet before the late termination is confirmed.

## Usability risks

- **The player hunts for a Sell button** - prevention: the no-sale panel explains the service credit and no price appears; recovery: the follower preview shows where the value actually lands.
- **Seed set is discovered too late** - prevention: the termination deadline and a heading indicator stay on the cover row; recovery: terminate late with the seedbank cost and lost credit shown.
- **Grazing is expected to pay cash** - prevention: the graze sheet shows the biomass floor and feed value, not a price; recovery: the refusal names the herd or biomass requirement and keeps the field selected.
- **Trust risk: the service credit is double-counted mentally** - prevention: the watermark states it posts once per field-year; recovery: the ledger line in Finance shows the single posting with its memo.

## Emotional experience and pacing

- **Before:** a stewardship mood - doing right by the land, with a quiet cost.
- **During:** attention to biomass and the calendar; the deadline countdown is the only urgency.
- **After:** satisfaction at a clean termination and a richer follower field; regret at a seed-set mistake, framed as a lesson, not a scold.
- **Peak and ending:** the termination pass is the peak; the follower preview is the ending. Remove the feeling that the work was pointless because nothing was sold.

## Juice and feedback moments

- **Canopy closes over the rows** (level 2): the biomass bar fills to the settled value and the stage chip steps from vegetative to winter dormancy; reduced motion: final bar; sound: none.
- **Termination pass** (level 2): the stand chip turns to terminated, the residue line updates and the seedbank band steps down; reduced motion: static state; sound: a soft rustle, opt-in.
- **Service credit posts** (level 3): the credit lands on the season summary with the nitrogen and follower lines, ending exactly on the posted cents; reduced motion: final summary; sound: one warm chime, opt-in.

## Open questions

- Should the seedbank ever be a number, or is the band the honest ceiling given the engine withholds the raw value?
- Is grazing a legitimate strategy here, or a trap that always loses the service credit?
- How strong should the delayed-planting penalty feel before it teaches frustration instead of a lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] No screen offers a sale price or Sell action for cover mix.
- [ ] The termination deadline and seed-set risk are visible before the window closes.
- [ ] The follower preview shows the N, quality and weed effects at stake.
- [ ] The service credit posts once per field-year, with a watermark, and never as buyer cash.
- [ ] An unterminated stand and the seedbank survive the year boundary and are findable again.

## Core dependencies (out of scope)

- Biomass, seedbank and service-credit models are engine calibration; the UI displays them.
- The grazing biomass gate and the termination age rule are engine truth.
- The no-sale guard for a null-price crop is catalog and engine truth; the UI never invents a buyer.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The cover-mix row is one line inside the stone and weed pass planner (`crop-desk.tsx:1076-1089`), not a cover card: it shows biomass and the credit but not the stage bands, GDD fraction, seeded day or the frost/seed-set state that `coverMixStageForStand` already computes (`phenology.ts:551-560`).
  - The termination window shown is the projection's spring day 60-151 (`observe-views.ts:2855-2859`), while the catalog's planting window is Sep 1-Oct 5 (`cover_mix.json`); the only hard gate in the engine is the 30-day minimum age on the companion intercrop path (`intercropping.ts:93,450-451`). A student sees a calendar window that no rule actually enforces.
  - No surface names the seed mix or its rates. The catalog's 70 lb/ac rye, 16 clover and 7 radish (`cover_mix.json`) and the engine's `INTERCROP_PROFILES.cover_mix` (`intercropping.ts:77-85`) are invisible.
  - The service credit appears as a number with no watermark, so the once-per-field-year rule (`crop-operations.ts:1484-1556`) is unreadable; a player cannot tell earned from already-posted from lost.
  - Intercrop alerts arrive only in the global Alerts tab, which shows the first ten priority-sorted alerts (`journal-panel.tsx:346-362`), with no cover-specific grouping, no deadline, and no enabling-tool button.
  - The graze floor (800 kg/ha, `intercropping.ts:102`) and the no-herd refusal are only visible after opening the Manual tool; no Guided sheet shows the gate before commitment.
  - Weed seedbank is deliberately published as a band, never the raw value (`observe-views.ts:2956-2958`), but no cover-specific panel reads it, so the rye seed-set contribution is never named.
  - The follower-field effect is the emotional payoff of the prompt and nothing in the dashboard shows it; `rotationHint` only says "legume N credit possible" (`crop-plan.ts:243-246`).
  - The no-sale rule is unstated: because `cover_mix` has no base price and no sell action, the player simply finds nothing and cannot tell whether that is a bug, a missing unlock, or the design.
  - There is no cover empty state: with no cover stand the planner prints "No cover-mix stand reported." (`field-pass-planner.tsx:245-255`) and offers nothing to do next.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
