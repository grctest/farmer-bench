# Conception-to-weaning farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/90-conception-to-weaning-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page has a breeding tab with a reproduction timeline, lifecycle rows, condition gauge, withdrawal clocks and sale blocks, and breeding is a curated action, but there is no gestation-day or loss-risk model, no calving pen, no newborn tray, no weaning card and no sale-gate ticket.

## What the prompt asks for

- See the herd's reproductive state: species, age, condition, health, feed and water cover, breeding status, gestation day, calving risk and neonatal state.
- Conceive well: natural or AI breeding with sire and heat inputs, or a sync protocol that resolves timed AI on its published 7-14 day date at Night.
- Carry the pregnancy: gestation through the Night tick, loss risk, due-date observations and rebreeding state, with one authority deciding the birth day.
- Calve safely: dystocia risk for sire and dam, the assist window in the final week, `jack`, `vet` or `section` methods, fees, calf loss, dam health and recovery.
- Care for the newborn: colostrum inside two days, minerals, shelter, withdrawal after a copper mistake, and missed calves accounted for.
- Wean and sell legally: growth to a saleable state, then sale and processing outlets that enforce identical standstill, quarantine, withdrawal, certificate, deadstock, head-count and price gates.
- Compare honestly: managed versus neglected reproduction under the same seed by costs, surviving head, growth, receipts, herd NAV and forced-liquidation value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd reproductive state including gestation day, calving risk and neonatal state | partial | partial | no | The herd page shows a condition gauge, reserve meters, breeding status, days bred, calving due day and lactation day (`animals-desk.tsx:552-756`, `herd-plan.ts:128-235`); gestation day, calving risk and neonatal state are never parsed, though `get_herd_status` returns dam-side calving risk and colostrum status (`foundation.ts:141`, `388`, `492`, `518-527`) |
| Conceive: natural or AI breeding with sire and heat, sync protocol on its published date | partial | partial | no | `breed` is curated (`action-catalog.ts:273-281`); `schedule_sync_protocol` (`advanced-reproduction.ts:21-40`) is not, and its description says timed AI resolves the next Night rather than a published 7-14 day date |
| Carry the pregnancy: gestation tick, loss risk, due observations, rebreeding, one birth-day authority | partial | no | no | Only the due day is shown (`herd-plan.ts:260-267`); no gestation day, loss-risk band, authority marker or rebreeding state |
| Calve safely: dystocia risk, assist window, methods, fees, outcome bands | partial | partial | no | `manage_livestock action=parturition` (assist) exists (`livestock.ts:92`) and `get_herd_status` publishes dam-side dystocia risk (`foundation.ts:388`, `518-527`); there is no calving pen, assist window or method comparison |
| Newborn care: colostrum window, minerals, shelter, withdrawal, missed calves | partial | partial | no | `give_colostrum` (`foundation.ts:181-186`) and `manage_livestock action=colostrum` exist as raw tools; withdrawal clocks render on the herd page (`animals-desk.tsx:712-724`, `herd-plan.ts:281-329`); no newborn tray lists calves, hours left or misses |
| Wean and sell legally with identical gates at every outlet | partial | partial | partial | Sale blocks and withdrawal clocks are shown (`herd-plan.ts:625-652`); the sell action is curated and the generic settlement preview exists (`settlement-preview.ts:148-200`); no weaning card, growth curve or per-outlet gate comparison |
| Compare managed versus neglected reproduction in the season summary | partial | no | no | `season-recap.tsx:50-165` is a generic money/score recap with no reproductive cohort comparison |
| Result visible in the journal and inbox | yes | yes | partial | Journal and inbox carry each tool result; the AI cockpit shows raw tool calls only (`AIScreen.tsx:806-830`) |

Legend: yes = the surface exists and is specific to the requirement; partial = a generic or inferred version exists; no = no player-facing surface.

## Gaps

- The herd page is a record viewer, not a reproductive workspace: the Breeding tab combines `section('reproduction')`, `ReproTimeline` and `LifecycleRows` (`animals-desk.tsx:722-727`), and both timelines render only status, due day and lactation day (`herd-plan.ts:241-273`, `433-467`).
- No gestation day or loss-risk band. `get_herd_status` has calving-interval and dam-side risk data (`foundation.ts:388-500`), but the frontend's `HerdSnapshot` never reads them.
- No single "birth-day authority" marker, so the player cannot see whether the species clock, the caller's gestation input or the Night tick decides the birth day.
- No calving pen: assist methods, fees, outcome bands and the final-week window are only inside the `manage_livestock` schema (`livestock.ts:92-100`).
- No newborn tray: colostrum hours left, fed or missed, and the survival effect are not shown; `give_colostrum` (`foundation.ts:181`) is reachable only as a generic form.
- No weaning card or growth curve, so "not heavy enough to sell" has no target or progress.
- No sale ticket with per-line estimate/settled markers for a herd; the herd sale uses the generic action dialog and settlement preview (`settlement-preview.ts:148-200`), and outlet gates (standstill, quarantine, certificate, deadstock, head count) are not laid out side by side.
- The sync protocol tool contradicts the prompt: its current description says timed AI resolves the next Night (`advanced-reproduction.ts:31-34`), while the prompt and the calendar model expect a published 7-14 day date.
- No breeding calendar: the Animals desk lists herds and records, not dams with condition, days since service, open or bred state and a primary action.
- No seasonal summary of live head, losses and weaning receipts; `season-recap.tsx` has money and score only.
- `suggestions.ts` has a herd-risk suggestion for heat, bedding or withdrawal (`suggestions.ts:229-266`) but nothing for a dam near calving, a newborn window closing or a calf ready to wean.

## Proposed UX

- **Animals desk -> Herd page, restructured as a reproductive chain:** a header strip "Bred -> Pregnant -> Calving -> Newborn -> Weaned" where each link is a chip with a state, a risk band and the next action; clicking a link opens the matching panel.
- **Breeding calendar:** dams with condition score, days since last service, open or bred, gestation day, expected calving and a primary action; a due-date column labels forecast dates as forecast.
- **Pregnancy timeline:** served day, expected calving, current gestation day, loss-risk band and a single "birth day source" marker naming the authority; a rebreeding state after a loss.
- **Calving pen:** the dam, dystocia risk with its inputs (sire weight, dam condition), the assist window, three methods (`jack`, `vet`, `section`) with fees and outcome bands, and a post-birth card that reports dam health and recovery.
- **Newborn tray:** one row per calf with hours left in the colostrum window, fed/missed state, a withdrawal chip and a Feed colostrum button; a lost calf stays as a row with its cause, never a silently dropped count.
- **Weaning card:** age, weight curve against the saleable target, saleable or not, and the reason if not.
- **Sale ticket:** head, weight, base price, each gate (standstill, quarantine, withdrawal, certificate, deadstock, head count), fees, net - each line marked estimate or settled, with the same ticket for every outlet.
- **Empty state:** "No dam is due. Breeding appears here when you own breeding-age livestock."
- **Season summary:** a reproductive cohort section - costs, surviving head, weaned head, growth, receipts, herd NAV and forced-liquidation value - for the managed path and a neglected comparison.

## Data and server needs

- Add a `ReproductionDeskView` to `protocol.ts`/`DeskViews`: dams (id, species, condition, gestation day, due window, loss-risk band, birth-day authority, dystocia risk with inputs, assist window), newborns (id, damId, hoursLeft, colostrumFed, withdrawal, outcome), weaning (age, weight, target, saleable) and outlet gates.
- Project the `get_herd_status` readout (`foundation.ts:141`) into the herd page instead of re-parsing raw herd fields in `herd-plan.ts`.
- Publish the colostrum window remaining per calf and the survival effect of a miss; today only the tool result carries it (`foundation.ts:181`).
- Return gates for every outlet in one shape so the ticket can compare them; the settlement preview already handles line items (`settlement-preview.ts:148`).
- Reconcile the sync protocol contract: either publish the actual timed-AI resolution date or say "next Night" in the UI, and never imply a date the engine will not keep.
- If the engine does not publish a projected calving date, show the due window and "no exact date", not a UI-invented day.

## Accessibility

- Keyboard: calendar -> dam -> action -> confirm; the calving pen traps focus and restores it.
- No colour-only status: pregnant, open, due, at-risk, fed, missed and withdrawal each carry an icon and a word.
- Units and tabular figures: days, litres, calves, kg, cents.
- The pregnancy timeline has a text summary and the newborn tray is a real table with row headers.
- Reduced motion removes calf-count animation; sound is opt-in.
- Eighth-grade copy; conception, gestation, dystocia, colostrum and weaning are explained on first use.

## Player mental model and learnability

- **Prerequisites:** animals mate, carry young, give birth and nurse; calves grow and can be sold.
- **Likely misconception:** "a bred dam is a weaned calf." Conception, gestation loss, difficult births, colostrum and growth can each break the chain. The timeline must show each link with its risk band, and the first loss must be explained at the link where it happened.
- **First success:** a healthy calf born and fed colostrum in time.
- **Teaching order:** breeding, conception, gestation, calving assist, colostrum, weaning and sale.
- **Safe practice:** practice herd; services are previewed; an assist is confirmed with fees; a sale is previewed.

## Usability risks

- **The player expects AI to resolve the next Night** - prevention: the published AI date is on the calendar; recovery: an alert explains a delayed resolution.
- **A loss is attributed to the wrong stage** - prevention: the timeline marks the stage where a loss occurred with its cause; recovery: the history shows each stage's outcome.
- **Caller inputs are assumed to control gestation** - prevention: the timeline labels the authority that sets the birth day; recovery: the card explains why a caller value was ignored.
- **Trust risk: a sale gate is missed** - prevention: the ticket shows every gate before cash; recovery: the refusal names the release.
- **Trust risk: a mortality stub is mistaken for the real engine** - prevention: the summary cites the live path the game uses; recovery: no UI death is shown without a journal cause.

## Emotional experience and pacing

- **Before:** hopeful planning, a herd to bring around.
- **During:** a long attentive middle, sharp at the birth, tender at the calf.
- **After:** pride at weaning; honest grief at a loss.
- **Peak and ending:** the first weaned saleable calf is the peak; the calf-crop tally is the ending. Remove the feeling of randomness: every outcome shows its cause and the next lever.

## Juice and feedback moments

- **Conception confirmed** (level 2): the dam row flips to bred with a single warm pulse; reduced motion: static flip; sound: one soft bell, opt-in.
- **Calf born** (level 3): the newborn row appears in the tray and the pen settles; reduced motion: static row; sound: a soft calf call, opt-in.
- **Colostrum fed** (level 2): the calf row turns fed with a short glow; reduced motion: static; sound: none.
- **Weaned sale ticket** (level 3): the net counts to its final value; reduced motion: final ticket; sound: a coin settle, opt-in.

## Open questions

- Should the gestation timeline show the exact birth day or a due window?
- Should a lost calf appear as an individual or as a count at standard detail?
- How much of the breeding method choice (natural, AI, protocol) belongs before the first calving?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Breeding shows the condition gate, fee and conception band before commit.
- [ ] A protocol's AI date is shown exactly and not implied to resolve the next Night.
- [ ] The pregnancy timeline names the single authority that sets the birth day.
- [ ] Dystocia risk is visible with the assist window, method fees and outcome bands before an assist is confirmed.
- [ ] A newborn shows hours left in the colostrum window, and a missed calf is accounted for with its effect.
- [ ] Copper or treatment withdrawal blocks the correct sale outlets with the release day.
- [ ] Every sale outlet enforces the same gates, rejects caller prices, and posts cash once.
- [ ] The season summary separates technical support from economic viability.

## Core dependencies (out of scope)

- Conception probability, dystocia risk, gestation and birth processing, colostrum window and mortality inputs, growth curves, sale gates and NAV are engine-owned; the UI displays their results.
- The `mortalityCheck` compatibility stub with no live caller (C-01) is an engine issue; the UI relies on the live `dailyMortality`/colostrum path and never presents the stub as the mortality engine.
- The sync protocol's actual resolution timing is engine behavior; the UI must state what the engine does, not what the calendar would prefer.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - The herd page is a record viewer, not a reproductive workspace: the Breeding tab combines `section('reproduction')`, `ReproTimeline` and `LifecycleRows` (`animals-desk.tsx:722-727`), and both timelines render only status, due day and lactation day (`herd-plan.ts:241-273`, `433-467`).
  - No gestation day or loss-risk band. `get_herd_status` has calving-interval and dam-side risk data (`foundation.ts:388-500`), but the frontend's `HerdSnapshot` never reads them.
  - No single "birth-day authority" marker, so the player cannot see whether the species clock, the caller's gestation input or the Night tick decides the birth day.
  - No calving pen: assist methods, fees, outcome bands and the final-week window are only inside the `manage_livestock` schema (`livestock.ts:92-100`).
  - No newborn tray: colostrum hours left, fed or missed, and the survival effect are not shown; `give_colostrum` (`foundation.ts:181`) is reachable only as a generic form.
  - No weaning card or growth curve, so "not heavy enough to sell" has no target or progress.
  - No sale ticket with per-line estimate/settled markers for a herd; the herd sale uses the generic action dialog and settlement preview (`settlement-preview.ts:148-200`), and outlet gates (standstill, quarantine, certificate, deadstock, head count) are not laid out side by side.
  - The sync protocol tool contradicts the prompt: its current description says timed AI resolves the next Night (`advanced-reproduction.ts:31-34`), while the prompt and the calendar model expect a published 7-14 day date.
  - No breeding calendar: the Animals desk lists herds and records, not dams with condition, days since service, open or bred state and a primary action.
  - No seasonal summary of live head, losses and weaning receipts; `season-recap.tsx` has money and score only.
  - `suggestions.ts` has a herd-risk suggestion for heat, bedding or withdrawal (`suggestions.ts:229-266`) but nothing for a dam near calving, a newborn window closing or a calf ready to wean.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
