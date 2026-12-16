# Cover mix - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/15-cover-mix.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a single cover-mix credit row (biomass, projected service credit, spring termination window) and the standing-cover alert exist, and termination already posts the nitrogen and service credits, but the seed mix, GDD progress, seed-set risk, seedbank trend, follower preview and the no-sale explanation that carry the stewardship story are absent from every mode, and the interseed and graze paths live only in the raw tool index.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/15-cover-mix.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 220 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| No screen offers a sale price or Sell action for cover mix | gap holds | gap: the no-sale guard is engine truth and Gate 8 is met, but the rule is implicit in the UI - with no base price and no sell action the player cannot tell a bug from a missing unlock from the design, and no panel explains where the value lands. [assertion: Error: expect(locator).toBeVisible() failed] |
| The termination deadline and seed-set risk are visible before the window closes | gap holds | gap: CM-06 - the cover row shows biomass and a fixed spring window only: no GDD, seeded day, frost or seed-set flag, and the catalog seeding window is unread. [assertion: Error: expect(locator).toBeVisible() failed] |
| The follower preview shows the N, quality and weed effects at stake | gap holds | gap: Gate 4 is met for the documented follower effects in the engine, but no follower-effect projection exists on the desk; the rotation hint only says "legume N credit possible". [assertion: Error: expect(locator).toBeVisible() failed] |
| The service credit posts once per field-year and never as buyer cash | gap holds | gap: CM-03 and Gate 5 (mostly met; the service watermark has no rollover reader) - the posted watermark is never projected, so earned, posted and lost credits look identical, the bare dollar figure reads like settled cash, and the intercrop path has no service credit at all. [assertion: Error: expect(locator).toBeVisible() failed] |
| An unterminated stand and the seedbank survive the year boundary | gap holds | gap: CM-05 and Gate 5 - the seedbank trend has no panel, and no year-boundary carry line makes an unterminated stand or the seedbank findable again; there is no seed-set weed escape, the seedbank rises generically while any stand stands. [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears on a player surface; `plant_intercrop` and… | gap holds | gap: CM-06 - the desk still prints raw tool names (get_nutrient_status, get_nitrogen_balance) and machine ids; the intercrop verbs are reachable only through the raw tool index, not a player surface, and the enabling tool is mislabelled. [assertion: Error: no snake_case engine identifiers outside the allowed set] |
| The termination day is bounded to the window, unit-labelled, and defaulted to today;… | gap holds | gap: CM-04 - there is no termination day control on the desk, and the biomass and credit lines carry no GDD or basis label; the intercrop path has no planting-window, soil-temperature or seedbed gate. [assertion: Error: expect(locator).toBeVisible() failed] |
| The projected credit is labelled as an estimate until it posts, and the receipt stage… | gap holds | gap: CM-01 - the credit renders as a bare dollar figure with no projected label, no termination receipt shows the posted value or the seedbank delta, and intercrop termination banks a flat N credit regardless of biomass. [assertion: Error: expect(locator).toBeVisible() failed] |
| The Graze control, when disabled, shows its reason in text; a test names that the… | gap holds | gap: CM-02 - grazing lives only in the Manual tool dialog: no Guided Graze control exists, so no disabled reason is rendered beside the biomass gate, and graze-then-terminate double-banks feed, manure and the full N credit with no watermark. [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the cover card and follower preview have no horizontal overflow, and axe… | gap holds | gap: neither a cover card nor a follower preview exists, and there is no terminate dialog to open on the desk. [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- One cover header per field: species mix at 70/16/7 lb/ac rye-clover-radish, biomass, GDD toward 750 at 0/25 °C, seeded day, termination deadline, frost risk and seed-set flag.
- A service card for the 5,000¢/ac credit with its field-year watermark and an earned/reduced/lost state, labelled a projection until it posts.
- A seedbank panel with the weed-pressure trend and the rye seed-set contribution named.
- A follower preview: +38 lb/ac N, +2% quality, -0.05 weed pressure, each marked at risk while the stand is unterminated.
- A no-sale panel: no price, no lot, no donation cash - the value is the service credit and the next crop.
- Bounded controls: a terminate day picker clamped to the window with the credit and seed-set risk recomputed as it moves; a graze herd picker with head count beside the biomass gate; the mix as a labelled default, never free text.
- Warnings before the window closes - seeding window, low biomass, deadline near, rye heading, frost, grazing denied - each with the enabling tool.
- Recovery at a real cost: late termination, mowing, grazing, residue management, re-seed.
- A receipt in the dialog after termination (credit earned or reduced, seed-set yes/no, seedbank delta, follower effects) with "Do another".
- An empty state that teaches the two-step interseed-then-terminate plan instead of a dead end.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cover header: mix, biomass, GDD/750, seeded day, deadline, frost, seed-set | partial | no | no | `CoverMixRow` `field-pass-planner.tsx:173-199` shows biomass and the window text only; projection `observe-views.ts:3467-3480` has stage but no GDD, seeded day or seed-set |
| 70/16/7 seed mix and the Sep 1-Oct 5 seeding window | no | no | no | Catalog only (`cover_mix.json` `planting.window`, `seed_rates`); no UI reads them |
| Interseed action | no | partial | no | `plant_intercrop` `intercropping.ts:22-44` is a specialist tool, reachable only through the tool index (`action-catalog.ts:2656-2690`) |
| Terminate with window and projected credit | partial | yes | no | Guided `terminate_crop` `action-catalog.ts:270-277`; the intercrop path is `terminate_intercrop` `intercropping.ts:86-130` |
| Graze with the biomass gate | no | partial | no | `graze_cover_crop` `intercropping.ts:46-84`, floor `MIN_COVER_FORAGE_KG_HA = 800` `intercropping.ts:102`; no Guided entry |
| Service credit with watermark | partial | no | no | Projected credit `observe-views.ts:3472-3475`; posted watermark `serviceCreditPostedYearIndex` `crop-operations.ts:1552` is never projected |
| Seedbank trend | no | no | no | Seedbank persists `crop-operations.ts:1507-1509`; only a weed band is published `observe-views.ts:3564-3580` |
| Follower preview (N, quality, weeds) | no | no | no | No projection exists; N credit is `intercropping.ts:459` and `crop-operations.ts:1393-1478` |
| No-sale explanation | no | no | no | `cover_mix` has `base_price: null` (`cover_mix.json`), so the absence is silent |
| Deadline and heading warnings | partial | no | no | Intercrop alert `observe-alerts.ts:1981-1990`; the Alerts tab shows priority-sorted lines (`journal-panel.tsx:346-362`) |
| Rotation hint for the next crop | partial | no | no | `covermix` counts as a legume (`crop-plan.ts:190,216-247`), rendered `crop-desk.tsx:1031-1038` |

## Gaps

- The cover surface is one list item inside the stone and weed pass planner (`crop-desk.tsx:2041-2050`, `field-pass-planner.tsx:173-199`), not a card: no stage bands, GDD fraction, seeded day, frost chip or seed-set flag, even though `coverMixStageForStand` already computes the stage (`phenology.ts:551-560`).
- Two different cover paths exist and never meet. The projected `coverMix` slice fires only for a whole-field `cropStand.cropId === 'cover_mix'` (`observe-views.ts:3467`), while the interseeded companion lives in `field.intercrop` and is read by `intercropAlerts` (`intercropping.ts:515-568`). A student sees one or the other depending on how the cover got into the ground, with different tools (`terminate_crop` vs `terminate_intercrop`).
- The termination window on the row is the projection's fixed spring day 60-151 (`observe-views.ts:3476-3480`), not the Sep 1-Oct 5 seeding window in the catalog, and no surface explains the difference between planting late and terminating late.
- The service credit is a bare dollar figure: the once-per-field-year watermark (`crop-operations.ts:1495-1557`) is unreadable, so earned, posted and lost look identical, and the figure is a projection even though it renders like settled cash.
- The seedbank consequence is invisible. Termination multiplies `weedSeedbank` by 0.85 (`crop-operations.ts:1507-1509`), but no cover panel names the seed-set contribution, and the band-only publication (`observe-views.ts:3564-3580`) is not joined to the cover card.
- The follower-field effect - the emotional payoff - has no surface; `rotationHint` only says "legume N credit possible" (`crop-plan.ts:528-530`).
- The graze floor (800 kg/ha) and the no-herd refusal appear only inside the Manual tool dialog; no Guided sheet shows the gate beside the biomass.
- The no-sale rule is implicit: with no base price and no sell action the player finds nothing and cannot tell a bug from a missing unlock from the design.
- The empty state is "No cover-mix stand reported." (`field-pass-planner.tsx:245-255`) with nothing to do next - no interseed entry, no window.

## Proposed UX

- **Entry:** Crops desk -> Cover mix card -> Cover sheet. The card keeps the credit line and adds a stage chip and "N days to terminate" countdown, one card per field with a cover stand or intercrop.
- **Cover header:** mix chips `rye 70 lb/ac` · `clover 16` · `radish 7`; biomass `1,850 kg/ha`; GDD `420 / 750`; seeded day; deadline with days left; frost chip; a seed-set flag that is icon plus words.
- **Service card:** projected `$X,XXX` for this field's acres with a dotted underline and "projected - posts at termination"; once posted, a watermark line "posted year 2 - once per field-year" and a solid figure.
- **Seedbank panel:** the pressure band, a trend arrow and one sentence naming the cause ("rye went to seed: pressure up"). No raw number, matching the engine's band-only publication.
- **Follower preview:** inherited N, quality note and weed direction, each greyed to "at risk" while the stand is unterminated; unpublished values read "not reported", never an estimate.
- **No-sale panel:** "This crop is not sold. Its value is the soil service credit and the next crop." No price, no Sell button, no buyer chip.
- **Terminate sheet:** a bounded day picker defaulted to today and clamped to the window, with biomass, expected N credit, residue fate, seedbank effect and the credit state recomputed as the day moves; confirm reads "Terminate cover".
- **Graze sheet:** herd picker with head count, biomass against the 800 kg/ha gate, feed value, and a plain refusal that keeps the field selected ("below the graze floor - wait for regrowth").
- **Empty state:** "No cover yet. Interseed between Sep 1 and Oct 5; terminate before the rye sets seed." with `Interseed` and `See the mix` actions.
- **Primary flow:** the card reads "cover on F-3 · 55 days to deadline" -> open the sheet -> read seedbank trend and follower preview -> terminate before heading -> the credit posts on the season summary -> the follower card shows the richer next crop.

## Data and server needs

- Extend the `coverMix` field projection (`observe-views.ts:3467-3480`) with `gddFraction`, seeded day, mix components and rates, `seedSetRisk`, and `serviceCreditPostedYearIndex`; the reader in `field-ops-plan.ts:189-217` already shows the shape is easy to consume.
- Project the existing `get_intercrop_status` payload (`ageDays`, `forageKgHa`, `nitrogenCreditKgHa`, `restDays`, `minimumTerminationAgeDays`, `terminationEligible`, `qualityFactor`, `intercropFactor` from `intercropping.ts:132-192,439-513`) into `TurnContext`; none of it reaches the desk today.
- Add a follower-effect projection derived from the termination settlement (`crop-operations.ts:1393-1478`): banked N, residue, seedbank factor and the posted credit, so the preview is engine-derived rather than a UI estimate.
- Publish the catalog seeding window and seed rates through the field projection, not a hard-coded frontend constant.
- Reuse the weed band (`observe-views.ts:3564-3580`) for the seedbank panel; keep the raw seedbank server-side.
- Keep the graze floor, the 30-day termination age (`intercropping.ts:93,450-451`) and the no-sale guard as engine truth the UI only names.

## Accessibility

- Keyboard path: Crops desk -> cover card -> sheet -> Terminate or Graze -> Review -> confirm; Escape returns to the card with the field still selected.
- Biomass, GDD, lb/ac, kg/ha and cents render with `tabular-nums` and units; the seed mix reads as text, never a colour-coded pie.
- Seed-set risk and frost are icon plus words; the frost chip does not flash.
- Reduced motion: the biomass bar jumps to its final width and the credit line appears in full; sound is opt-in and never the only channel.
- First-use tooltips for interseed, termination, seedbank and service credit reuse the glossary's plain definitions (`glossary.ts:65-70`).
- At 360 px the cover card stacks header, service card and follower preview in one column with no horizontal overflow; the biomass bar and deadline chip stay 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a cover feeds the soil and suppresses weeds, and it must be terminated before it competes with the next cash crop.
- **Likely misconception:** "a cover crop is a free field." The card shows the seed, labour and termination cost, and that an unterminated cover delays the follower.
- **First success:** terminating at a healthy biomass and watching the follower preview gain nitrogen and a quality note.
- **Teaching order:** interseed -> biomass -> terminate -> seedbank -> follower effects -> grazing.
- **Safe practice:** the practice field; the seed-set consequence is previewed in the terminate sheet before a late termination is confirmed.

## Usability risks

- **The player hunts for a Sell button** - prevention: the no-sale panel explains the credit and no price appears anywhere; recovery: the follower preview shows where the value actually lands.
- **Seed set is discovered too late** - prevention: the deadline and a heading indicator stay on the cover card; recovery: terminate late with the seedbank cost and the reduced credit shown.
- **Grazing is expected to pay cash** - prevention: the graze sheet shows the biomass gate and feed value, not a price; recovery: the refusal names the missing herd or biomass and offers mow instead.
- **Trust risk: the projected credit is read as settled** - prevention: dotted underline plus "projected - posts at termination" until the watermark stamps; recovery: the receipt repeats the posted figure with its ledger memo.
- **The service credit is mentally double-counted** - prevention: the watermark states once per field-year; recovery: the Finance desk line shows the single posting (`SOIL_SERVICE_CREDIT_MEMO`).
- **Grazing is disabled with no visible reason** - prevention: the Graze control keeps its place with "needs a herd and biomass" and the gate value beside it; recovery: the denial names the shortfall.

## Emotional experience and pacing

- **Before:** a stewardship mood - doing right by the land, with a quiet cost.
- **During:** attention to biomass and the calendar; the deadline countdown is the only urgency.
- **After:** satisfaction at a clean termination and a richer follower field; regret at a seed-set mistake, framed as a lesson.
- **Peak and ending:** the termination pass is the peak; the follower preview is the ending. Remove the feeling that the work was pointless because nothing was sold.

## Juice and feedback moments

- **Canopy closes over the rows** (level 2): the cover card greens up as biomass crosses the threshold and the stage chip steps; reduced motion: static bar; sound: none.
- **Termination pass** (level 2): the stage chip turns terminated, the residue line updates and the seedbank band steps down; reduced motion: static state; sound: a soft rustle, opt-in.
- **Service credit posts** (level 3): the credit lands on the season summary beside the nitrogen and follower lines, ending exactly on the posted cents; reduced motion: final summary; sound: one warm chime, opt-in.
- **Seed-set warning** (level 2): the rye-head icon appears with the deadline; reduced motion: static amber card; sound: one low note, opt-in.

## Open questions

- Should the seedbank be a number, or is the band the honest ceiling given the engine withholds the raw value?
- Is grazing a legitimate strategy here, or a trap that always loses the service credit?
- How strong should the delayed-planting penalty feel before it becomes frustrating rather than instructive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] No screen offers a sale price or Sell action for cover mix.
- [ ] The termination deadline and seed-set risk are visible before the window closes.
- [ ] The follower preview shows the N, quality and weed effects at stake.
- [ ] The service credit posts once per field-year with a watermark, and never as buyer cash.
- [ ] An unterminated stand and the seedbank survive the year boundary and are findable again.
- [ ] No raw tool name, JSON or id appears on a player surface; `plant_intercrop` and `terminate_intercrop` live only in a title.
- [ ] The termination day is bounded to the window, unit-labelled and defaulted to today; biomass, GDD and the credit show units and a basis.
- [ ] The projected credit is labelled an estimate until it posts, and the receipt shows the posted value and the seedbank delta.
- [ ] The Graze control, when disabled, states its reason in text; a test names that the reason is visible.
- [ ] At 360 px the cover card and follower preview have no horizontal overflow, and axe reports no serious or critical violations with the terminate dialog open.

## Core dependencies (out of scope)

- Biomass, seedbank and service-credit models are engine calibration; the UI displays them.
- The grazing biomass gate and the termination age rule are engine truth.
- The no-sale guard for a null-price crop is catalog and engine truth; the UI never invents a buyer.
