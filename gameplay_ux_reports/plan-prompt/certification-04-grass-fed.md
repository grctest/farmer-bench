# Grass-fed certification - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/certification-04-grass-fed.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Certification desk has a dedicated Grass-fed certification card that already shows the program terms, the eligibility line, the honest carryover warning, a dated grazing log, the pasture rotation table and the "not modelled" claim limits (certification-desk.tsx:565-827), fed by a bounded projection with records, grazing herds, pasture acres and an eligibility reason (observe-views.ts:1167-1245). But there is no paddock map link with grazing shading, no season summary of grazing days, no per-paddock "no grazing recorded" state, no grazing record form with derived days, no audit panel, and the premium is only reported inside a sale result. This run adds that the grazing log has no evidence or completeness column at all (certification-desk.tsx:659-694), that the records line reads `0/0` before certification (certifications.ts:337-352; certification-desk.tsx:646-650), and that the credentials slice is also dumped as a dotted-path readout on the Market desk (market-desk.tsx:1328; market-depth.tsx:1416-1471).

## What the prompt asks for

- Grass-fed as a pasture-based claim: enrolment gated on grazing and pasture state, grazing records that persist for audit, and a premium on eligible outlets.
- Concrete pasture evidence: paddocks, grazing days, stocking, rotation notes and the herd involved.
- The premium shown where it is real and explained where it is not, with honest disclosure when a one-year transition makes it carryover-only.
- Records, audit, suspension and the sale premium visible and recoverable.
- The stewardship link: better pasture records support the claim and the player's understanding of the rotation.
- Guided Farm: a grass-fed card in herd and pasture views, a grazing-record reminder, a premium preview at the first livestock sale.
- Manual: Records -> Certifications -> Grass fed row; pasture detail -> Grazing log; More Tools entries; the livestock sale screen.
- AI cockpit: grazing checks, record calls, audit events and eligible-processor sales.
- Farm-fed forms: pasture acres prefilled from the chosen pasture (whole, bounded), herd from a picker, paddock from the paddock list with map shading, dates bounded to the season with no end before start, and days grazed derived read-only - never a typed paddock id or day count.
- In-dialog receipts: Apply ends with fee once, dated status, records still needed and the activation note; each grazing record names paddock, dates, days counted and the season total after it.
- Sale preview prints base price, the grass-fed premium line and the outlet rule in one block, so an eligible and an ineligible outlet can be compared without selling; missing records name the paddock and date range needed.
- An ineligible outlet shows an explicit no-premium reason, and an unlogged paddock reads "no grazing recorded", never 0 days.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grass-fed terms visible (10%, 1,200¢/ac, 1 record, 20% audit) | partial | partial | partial | catalog `certifications.json:86-99`; `GrassFedCard` `certification-desk.tsx:565-827`; view `observe-views.ts:1167-1245`; observation type `observe.ts:2576-2617` |
| Enrolment gated on pasture or grazing state | partial | partial | no | eligibility line `certification-desk.tsx:619-623`; `certificationPracticeReady` `certifications.ts:471-489` |
| Pasture evidence: paddocks, acres, herds, rotation | partial | yes | partial | pasture table `certification-desk.tsx:704-793`; grazing herds text `:781-791`; `PastureDeskView` from `desk-views` |
| Dated grazing log persisted for audit | partial | partial | partial | grazing log table `certification-desk.tsx:659-694`; records slice `observe-views.ts:1203-1211` |
| Season summary of grazing days | no | no | no | only a per-kind record count `certification-desk.tsx:695-700`; no days grazed anywhere |
| Paddock map link with grazing shading | no | partial | no | `Open pasture board` button `certification-desk.tsx:794-803`; no map shading or filter link |
| Per-paddock "no grazing recorded" state | no | no | no | paddock table shows rest/residual/rotation only `certification-desk.tsx:745-771` |
| Grazing record form with derived days | no | partial | partial | `log_certification_record` (`certification.ts:264-388`); not curated; no form on the card |
| Apply with fee and dated status | partial | partial | partial | curated action `action-catalog.ts:1128-1134`; fields `action-fields.ts:883-895`; wizard `program-application-wizard.tsx` |
| Audit window, result, suspension and recovery | partial | partial | no | audit badge `certification-desk.tsx:603-605`; seeded schedule `certification.ts:443-496`; reinstatement deadline `observe-alerts.ts:772-781` |
| Premium at eligible outlet with reason when absent | no | no | no | resolved at sale `certifications.ts:1039-1222`; processor gate `certifications.ts:301-306`; result only `logistics.ts:2090-2105` |
| Honest activation note / carryover | partial | partial | no | `certification-desk.tsx:624-631`; `certifications.ts:212-226` |
| Claim limits stated, not implied | yes | yes | partial | `notModelled` list `certification-desk.tsx:817-823`; notes authored `observe-views.ts:1239-1243` |
| Record/apply receipts | no | no | no | receipt stage exists `action-dialog.tsx:1043-1085`; no grazing receipt |
| Guided card / reminder / sale preview | no | no | no | `suggestions.ts` has no grass-fed entry; no premium preview at sale |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- (remains) No grazing-day accounting. The card counts records by kind (`certification-desk.tsx:695-700`) and the paddock table shows rest days and residual cover (`:745-771`), but no view adds up grazing days per paddock or per season, so the prompt's season summary and the derived-days field have nothing behind them.
- (remains) The map is a dead-end button. `Open pasture board` switches to the Animals desk (`certification-desk.tsx:794-803`), but paddock selection does not filter the log and the map has no grazing-history shading tied to certification records.
- (remains) Raw ids on the player surface: the grazing log prints `record.herdId` and `record.fieldId` in monospace (`certification-desk.tsx:689-690`), the paddock rows print `paddockId`/`herdId` (`:750-758`), and the products list prints raw `product_ids` (`:632-645`).
- (remains) A paddock with no record is indistinguishable from a well-rested one: the table prints rest days only, never "no grazing recorded", so silence reads as zero.
- (remains) The record form does not exist on the card. `log_certification_record` (`certification.ts:264-388`) requires a field or herd id, kind, day and year index, and it is not in the curated catalog; a student must find it in All tools and type ids for a claim that is supposed to be fed by pasture work.
- (remains) The premium never appears before a sale. It is resolved inside the sale (`certifications.ts:1039-1222`) and reported in the result (`market-channels.ts:1353-1364`, `logistics.ts:2090-2105`), so the player cannot compare an eligible outlet with an ineligible one, and a missing premium line has no reason.
- (remains) No audit experience beyond a percentage badge (`certification-desk.tsx:603-605`), even though the seeded schedule is already computable (`certification.ts:42-73,480-485`).
- (remains) No Guided card, reminder or first-sale premium preview; the entire claim lives one desk deep with no discovery path.
- (new) The grazing log has no evidence column and no per-row completeness: its headers are Date, Kind, Herd, Field only (`certification-desk.tsx:663-677`), and the view carries no evidence per row (`observe-views.ts:1203-1211`), so a record cannot be judged audit-ready from the card.
- (new) The records line reads `0/0` before certification, not `0/1`: `expectedRecords` is 0 unless the status is `certified` (`certifications.ts:337-352`), and the card prints it rather than the catalog requirement (`certification-desk.tsx:646-650`).
- (new) The card shows no outlet or processor eligibility at all, not even the processor names the welfare card lists (`certification-desk.tsx:352-357` vs `:565-827`), so the "premium on eligible outlets" half of the claim has no surface.
- (new) The same credentials slice is also rendered on the Market desk as a dotted-path readout (`market-desk.tsx:1328`; `market-depth.tsx:1416-1471,1478-1506`), which can disagree in presentation with the card's table.

## Proposed UX

- **Grass-fed card** with a header row: badge, eligibility chip, `10% premium`, `1,200¢/acre`, records `n of expected`, audit chance and the activation note; one primary action (`Apply` / `Log grazing` / `View audit`).
- **Grazing log as a real table**: paddock name, herd name, start and end dates, derived days, evidence chip, `complete/missing`; the season summary line reads `Season grazing: 42 days · North 18 · Creek 24`, with the same rows as a text list under the map.
- **Pasture map link with shading**: selecting a paddock on the pasture board filters the log; the map legend names the same paddocks and days as the table, and the map is never required because the list carries everything.
- **Per-paddock state**: a paddock with no grazing record reads `no grazing recorded` with an `Add` link pre-filled with that paddock, never `0 days`.
- **Grazing record form**: paddock from the paddock list (with map shading shown), herd from a picker, start and end dates bounded to the season with no end before start, days derived read-only, evidence required; Add disabled until evidence exists.
- **Application dialog**: pasture acres prefilled from the chosen pasture (whole number, 1 to its total), herd picker, `1,200¢/acre x N = total¢`, records required, audit chance and the activation sentence.
- **Sale preview block**: `Base price · Grass-fed premium 10% · Outlet rule` in one block for the selected outlet; an ineligible outlet prints `No grass-fed premium - this outlet does not accept the claim` with a link to eligible outlets and to the missing paddock/date range.
- **Primary flow:** open the herd or pasture -> read the card and the season summary -> apply with the fee total -> log grazing records through the season -> open the audit panel -> compare outlets at sale -> sell with the premium as its own line.

## Data and server needs

- Project grazing days per paddock and per season from the certification records plus herd movements (`observe-views.ts:1203-1211`); the engine keeps a herd's last graze day and a paddock's rest and residual, so the summary must be labelled as derived from records, not from a full bout log (the `notModelled` note says bouts are not kept, `observe-views.ts:1241`).
- Expose paddock ids with human names and map geometry through `PastureDeskView` so the log rows and the map shading share one key.
- Curate `log_certification_record` with a paddock/herd picker, season-bounded dates and an evidence prefill (`certification.ts:264-388`).
- Pre-sale outlet eligibility and withheld reason from `resolveCertificationSale` (`certifications.ts:1039-1222`), including the processor-outlet gate.
- Surface the seeded audit schedule and next audit day (`certification.ts:42-73,480-485`).
- Type the `credentials` slice (`protocol.ts:1519`) and add `startedAt`, `certifiedAt`, `daysRemaining`.
- Human names for covered products from the product catalog instead of raw `product_ids` (`observe-views.ts:1226`).

## Accessibility

- The grazing log is a table with headers and tabular dates; each row is tabbable and Enter opens the record form.
- Every map selection is mirrored in the paddock list, so the map is never required; the map's accessible description lists the same paddocks and grazing days as the log.
- The premium, fee and acres carry `%`, `¢` and `ac` units in tabular figures; the premium line reads "Grass-fed premium, X percent" in both preview and ticket.
- Audit and grazing deadlines are announced in the event rail and remain reviewable.
- At 360 px the log columns collapse to a stacked row (paddock, dates, days, evidence chip) with no horizontal overflow; Add and Apply stay 44 px targets; reduced motion disables map transitions.
- The record form groups fields with labels, keeps input on error, and Escape closes it with typed values preserved as a draft.

## Player mental model and learnability

- **Prerequisites:** the student knows cattle graze pasture and that a premium is a higher price at some buyers.
- **Likely misconception:** grass-fed is a label you buy. It is a claim about how the animals were raised, so the card is gated on grazing and pasture state and fed by grazing records - the eligibility line and the record table must carry that story.
- **First success:** log one grazing record with paddock, herd, dates and evidence, and see the audit-readiness count update.
- **Teaching order:** pasture state and eligibility, application and fee, grazing records across the season, the audit, then the premium at sale.
- **Safe practice:** it appears with the first grazing herd, and the first season is about building the log: the season summary and the map shading reward the habit before any premium exists.

## Usability risks

- **Missing a grazing record** - prevention: a season summary of grazing days and a complete/missing chip per row; recovery: the sale blocks the premium and names the paddock and date range needed.
- **Assuming an in-year payoff** - prevention: the application dialog gives the honest activation date; recovery: the premium line is shown only when it actually applies.
- **Confusing base price with premium** - prevention: the sale preview separates the two lines; recovery: the outlet rule note explains any absence.
- **Duplicate application** - prevention: Apply is disabled once status exists; recovery: the refusal links to the existing status with no second charge.
- **An unlogged paddock reads as zero days grazed** - prevention: the paddock row says "no grazing recorded", never 0; recovery: the row links to Add with the paddock prefilled.
- **A missing premium line reads as no premium** - prevention: an ineligible outlet shows "No grass-fed premium - this outlet does not accept the claim"; recovery: the note lists eligible outlets and any missing records.
- **A record row with no evidence reads as audit-ready** - prevention: an evidence chip and completeness state per row; recovery: the row opens the record form with the missing field.

## Emotional experience and pacing

- **Before:** ownership of a pasture and a herd.
- **During:** the season-long habit of logging rotations, rewarded by map shading and a growing season total.
- **After:** a claim that is earned by evidence, not asserted.
- **Peak and ending:** the audit-ready moment is the peak; the first eligible sale with a separate premium line is the ending. Remove tedium - logging must connect to the paddock map the player already uses.

## Juice and feedback moments

- **Grazing record logged** (level 1): the paddock shading on the map extends by the days grazed and the season total ticks up; reduced motion: the log row updates only; sound: none.
- **Season summary** (level 2): grazing days tally per paddock into a season total that settles on the exact figure; reduced motion: the data table updates; sound: none.
- **Premium sale** (level 2): the premium line slides in under the base price and settles; reduced motion: final figures; sound: none.

## Open questions

- Is a paddock map enough motivation to keep a grazing log all season?
- Do students understand the difference between grass-fed and welfare certification when both cards live in the same desk?
- Should the log be partially auto-filled from the player's own pasture moves, and how would the UI mark a derived record as evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands that grass-fed is about pasture and grazing evidence, not just a label.
- [ ] Grazing records can be logged with evidence and are visible in a season summary.
- [ ] The premium appears only on eligible outlets with complete records, and activation timing is honest.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] The sale preview separates base price, premium line and outlet rule.
- [ ] Duplicate applications never charge twice.
- [ ] Pasture acres and paddock are picked from farm data, bounded and unit-labelled; grazing days are derived from dates, not typed.
- [ ] An unlogged paddock reads "no grazing recorded", not 0 days.
- [ ] Apply and each grazing record end in an in-dialog receipt showing the season total and what is still missing.
- [ ] Each grazing log row shows an evidence chip and a complete/missing state, and the records line never reads `0/0` while a record is required.
- [ ] At 360 px the grazing log and paddock list do not overflow horizontally, and axe is clean with the record form open.

## Core dependencies (out of scope)

- Transition-year accounting, grazing eligibility and premium settlement are core-owned (`certifications.ts:186-192,1039-1222`); the UI displays them honestly.
- Pasture and grazing state come from the engine's land and livestock systems (`observe-views.ts:1167-1245`); the UI reads the existing pasture view rather than inventing one.
