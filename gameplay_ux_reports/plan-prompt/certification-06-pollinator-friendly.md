# Pollinator-friendly certification - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/certification-06-pollinator-friendly.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - Pollinator Friendly exists as a catalog program (6% premium, 1,000¢/acre, one annual record, 15% audit; certifications.json:123-143), the Apiary desk shows hives with drift geometry and pollination overlap (apiary-desk.tsx:660-684,783-805), the sprayer hygiene card publishes the label buffer and the distance to a sensitive site (sprayer-hygiene-card.tsx:183-190), and the pest triage warns about spraying at bloom when hives exist (pest-triage-wizard.tsx:191-198). But there is no pollinator certification card, no two-stream Habitat/Spray-practice checklist, no habitat map layer or buffer ring, no spray-ticket form tied to the claim, and the premium is only reported inside a sale result. The engine's pollinator gate already reads a completed low-drift ticket and habitat work (certifications.ts:371-432,490-516), so the evidence exists at the engine and is invisible at the UI. This run adds that the records line reads `0/0` before certification (certifications.ts:337-352; certification-desk.tsx:977-981), that the apiary drift distance is shown in kilometres while the spray buffer is in metres (apiary-desk.tsx:786-789 vs sprayer-hygiene-card.tsx:187-190), and that the credentials slice is also dumped as a dotted-path readout on the Market desk (market-desk.tsx:1328; market-depth.tsx:1416-1471).

## What the prompt asks for

- Pollinator-friendly as a habitat and spray-practice claim: habitat work, low-drift spray tickets, buffer distance and complete records before a premium.
- Two evidence streams visible and separate - "Habitat" and "Spray practice" - each with its own checklist and count.
- The buffer zone shown on the map, with a warning when a planned spray would endanger hives or habitat.
- Apply, keep records, pass audit and claim the habitat-based premium only where eligible.
- The link between pollination, hive health and the certificate taught without implying the badge alone guarantees yield.
- Guided Farm: a pollinator card when hives or flowering crops appear, a habitat step, a spray-safety warning before a risky application, a records reminder.
- Manual: Records -> Certifications -> Pollinator friendly row; field -> Habitat tab; More Tools entries; the spray planner with pollinator warnings.
- AI cockpit: habitat work, spray tickets, records, audit events and premium claims.
- Farm pickers for field (crop and hive distance shown), work kind and drift class from fixed lists, area bounded by field acres, wind bounded and defaulted from weather, buffer distance computed read-only - never a typed field id or buffer number.
- In-dialog receipts: Apply ends with fee once, dated status, the two stream counts and the audit chance; each habitat or spray ticket receipt shows the stream it counted, the row it completed and the buffer status at that moment.
- The spray safety card shows wind, drift class, product bee hazard and buffer distance together before the spray is confirmed.
- An unknown buffer reads "not checked - hive location unknown" and holds the spray at amber, never green; a risky spray warns before commitment with named alternatives.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pollinator terms visible (6%, 1,000¢/ac, 1 record, 15% audit) | partial | partial | partial | catalog `certifications.json:123-143`; credentials table `certification-desk.tsx:921-1001`; slice `observe-views.ts:1622-1659` |
| Two evidence streams with separate checklists | no | no | no | the program has one annual record requirement `certifications.json:131`; the engine checks habitat and a low-drift ticket as one gate `certifications.ts:371-432,490-516` |
| Habitat work recorded with field, kind, area, evidence | no | partial | partial | only `log_certification_record` (`certification.ts:264-388`), not curated; habitat gate `certifications.ts:399-432` |
| Low-drift spray ticket with drift class, wind, buffer | partial | partial | no | spray label pre-flight `sprayer-hygiene-card.tsx:183-190`; ticket terms include `bufferM` `spray-ticket-terms.ts:35,83,534-558`; the engine reads a completed ticket `certifications.ts:371-397`; no certification record link |
| Buffer distance visible and labelled | partial | partial | no | `bufferM required · distance to sensitive site` `sprayer-hygiene-card.tsx:183-190`; published `observe.ts:432-438`; no map ring |
| Habitat map layer with text list | no | no | no | no habitat layer in `_astro`; apiary siting tab lists hives only `apiary-desk.tsx:552-556` |
| Spray-safety warning before a risky spray | partial | partial | no | bloom/hive warning `pest-triage-wizard.tsx:191-198`; expired pollinator notice suggestion `suggestions.ts:343` |
| Drift geometry near hives | partial | partial | no | hive drift factor, nearest target km and basis `apiary-desk.tsx:783-805`; parsed `apiary-plan.ts:192-200` |
| Hive/pollination context | partial | yes | partial | pollination tab `apiary-desk.tsx:660-684`; `pollinationRows` `apiary-plan.ts:517-543`; no-supply note `apiary-plan.ts:558-559` rendered at `neighbours-desk.tsx:777` |
| Apply with fee and dated status | partial | partial | partial | curated action `action-catalog.ts:1128-1134`; fields `action-fields.ts:883-895`; engine `certification.ts:80-254` |
| Audit window, result, suspension | partial | partial | no | audit cell only `certification-desk.tsx:982-986`; seeded schedule `certification.ts:443-496`; reinstatement `observe-alerts.ts:772-781` |
| Premium only with complete records and eligible outlet | partial | partial | partial | sale resolution `certifications.ts:1039-1222`; result only `market-channels.ts:1353-1364`, `markets-tool-sell-spot.ts:921-936` |
| No-premium reason before commitment | no | no | no | withheld reason exists only in the result `certifications.ts:1182-1188` |
| Apply/ticket receipts with stream counts and buffer | no | no | no | receipt stage exists `action-dialog.tsx:1043-1085`; no pollinator content |
| Guided card / habitat step / records reminder | no | no | no | `suggestions.ts` has only the expired-notice tip `:343`; no pollinator certification entry |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- (remains) No pollinator card. The program lives only as a credentials-table row (`certification-desk.tsx:961-995`); there is no stream checklist, buffer rule, audit panel or next action.
- (remains) The two evidence streams are not modelled in the UI. The catalog demands one annual record (`certifications.json:131`) and the engine collapses habitat work and a low-drift ticket into one enrolment gate (`certifications.ts:371-432,490-516`); the prompt's Habitat/Spray split needs two projections before it can be honest.
- (remains) The buffer is a number in a spray card, not a place. `sprayer-hygiene-card.tsx:183-190` prints metres required and metres to a sensitive site, and `observe.ts:432-438` publishes both, but no map layer draws a ring, and the apiary siting tab has no hive coordinates or buffer list (`apiary-desk.tsx:552-556`).
- (remains) The spray decision and the certification are disconnected: the label pre-flight exists, but there is no `Log ticket` that files a spray-practice record, and no form links a drift class, wind and buffer to the claim.
- (remains) An unknown buffer is not treated as risk: the card prints `distance Not published` as plain text (`sprayer-hygiene-card.tsx:188-190`), not as "not checked - hive location unknown" holding the spray at amber.
- (remains) The premium has no pre-sale story. It is resolved inside the sale (`certifications.ts:1039-1222`) and only reported in the result (`market-channels.ts:1353-1364`), so a missing line has no reason.
- (remains) The claim's limits are not stated on the certification row. The catalog says "No apiary-standing effect is simulated" (`certifications.json:141`) and the no-supply note exists (`apiary-plan.ts:558-559`, rendered at `neighbours-desk.tsx:777`), but the pollinator row repeats neither, so a student may read the badge as hive health or yield.
- (remains) No Guided card, habitat step or records reminder; the only pollinator nudge is the expired notice (`suggestions.ts:343`).
- (new) The records cell reads `0/0` before certification because expected records are only computed once certified (`certifications.ts:337-352`; `certification-desk.tsx:977-981`), so the one-record obligation is invisible while it matters.
- (new) Buffer units disagree across surfaces: the apiary desk shows the nearest target in kilometres (`apiary-desk.tsx:786-789`) while the spray card shows metres (`sprayer-hygiene-card.tsx:187-190`) - a player comparing "0.4 km" with "60 m" has to convert in their head.
- (new) The terms only exist after enrolment: the credentials table is fed from applications (`observe-views.ts:1622-1659`), so before applying the desk says "No certification programs published for this session" (`certification-desk.tsx:924-928`) even though `get_certifications.availablePrograms` has them (`certification.ts:409-422`).
- (new) The credentials slice is also rendered as a dotted-path readout on the Market desk (`market-desk.tsx:1328`; `market-depth.tsx:1416-1471,1478-1506`), a second developer-shaped surface for the same program data.

## Proposed UX

- **Pollinator-friendly card** in the Certification desk and linked from the Apiary desk header: badge, `6% premium`, `1,000¢/acre`, audit chance, status and one next action; a one-line honest scope note "The badge earns a buyer premium from habitat and spray records; it does not by itself raise hive health or yield."
- **Two-stream checklist**: `Habitat` rows (work kind, field, area, date, evidence) and `Spray practice` rows (ticket, drift class, wind, buffer, date), each with its own `X of Y` and complete/missing chip; the apply step names the incomplete stream and links to it.
- **Habitat map layer**: flowering areas, hives and the buffer ring with a legend and a text list of the same rows; selecting a field filters the checklist.
- **Spray safety card** before confirm: wind, drift class, product bee hazard, buffer distance and the verdict (`safe window`, `risky - choose a low-drift window`, `not checked - hive location unknown`), with named alternatives; the risky path requires an explicit acknowledgment.
- **Spray ticket form**: field from the field list (crop and hive distance shown, in one unit), product and drift class from fixed lists, wind bounded and defaulted from weather, buffer computed read-only; the ticket receipt shows the stream it counted and the buffer at that moment.
- **Application summary**: fee total, both streams, audit chance and the buffer rule in plain language before Apply.
- **Sale preview**: base price, pollinator premium line only when both streams and buyer eligibility pass, and a reason line naming the missing stream or the ineligible outlet.
- **Primary flow:** open the pollinator card -> do one habitat row -> plan a spray and read the buffer verdict -> log the ticket -> watch both streams fill -> apply with the summary -> check the audit -> sell with the premium line.

## Data and server needs

- Project the two evidence streams separately: habitat records and spray-practice records with their kinds, fields, days and evidence from the certification application (`compliance-state.ts:10-36`; completeness at `certifications.ts:594-625`), instead of one annual count.
- Publish hive locations (or an explicit "not located") and the computed buffer distance per field, in one unit, so a ring can be drawn honestly (`observe.ts:432-438` already carries `bufferM` and `distanceToSensitiveM` for the label seam).
- Expose the drift geometry per hive (`apiary-plan.ts:192-200`; `apiary-desk.tsx:783-805`) beside the field being sprayed, not only on the apiary tab.
- Curate a spray-ticket record action that files a `log_certification_record` with a spray kind, field, day and evidence from the completed spray (`certification.ts:264-388`; the engine already accepts a completed low-drift ticket at `certifications.ts:371-397`).
- Pre-sale eligibility and withheld reason from `resolveCertificationSale` (`certifications.ts:1039-1222`).
- Surface the seeded audit schedule and next audit day (`certification.ts:443-496`) and type the `credentials` slice (`protocol.ts:1519`).
- Keep the engine's not-modelled facts in the certification view (no apiary-standing effect, `certifications.json:141`; no per-stream audit chance unless the engine adds one).

## Accessibility

- The map has a text-list equivalent; buffer status is a labelled distance ("Buffer 42 metres, below the 60 metre minimum"), not a ring alone.
- Hazard warnings use icon plus words plus colour; the amber/unknown state is text, never colour only.
- The two checklists are real form tables with labels and error text; numbers carry `m`, `¢` and `%`.
- Keyboard: the checklists are tables with tabbable rows, the map layer has a text list with the same rows, the spray warning's alternatives are reachable without a mouse, and Escape closes the ticket form returning focus to the spray planner.
- At 360 px the stream checklists stack and the buffer label wraps under the map with no horizontal overflow; Log ticket and Apply stay 44 px targets; reduced motion disables map animations.
- The ticket form keeps input on error and announces validation politely.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be sprayed and that hives sit somewhere on the farm map; they do not need to know what a drift class means yet.
- **Likely misconception:** "the badge alone raises yield." The certificate earns a buyer premium from habitat and spray records; hive health and pollination are separate engine effects, and the card must keep them apart in plain words.
- **First success:** complete one habitat row and one low-drift spray ticket, and watch both checklist streams move from missing to complete.
- **Teaching order:** buffers first, then spray timing around hives, then habitat area, then the audit and the premium.
- **Safe practice:** the premium preview and audit-risk line update without applying, so a student can compare record sets before paying the fee.

## Usability risks

- **Spraying a blooming field without noticing the hive buffer** - prevention: the spray safety card shows wind, drift class and buffer status before confirm; recovery: the warning names the bee-toxic product and offers a low-drift window.
- **Assuming one evidence stream is enough** - prevention: the checklist labels Habitat and Spray practice separately with their own counts; recovery: the apply step names the incomplete stream and links to it.
- **Trusting a premium line on an ineligible outlet** - prevention: the sale preview shows the premium only when records and buyer eligibility both pass; recovery: the reason line names the missing stream or the ineligible outlet.
- **Reading a suspension as permanent** - prevention: the suspension banner shows the reason and recovery steps; recovery: the reinstatement path is one click from the banner.
- **An unknown buffer reads as zero risk** - prevention: an unknown hive location shows "Buffer not checked - hive location unknown" and holds the spray at amber, never green; recovery: the card links to placing the hive or choosing another field.
- **One stream's count is mistaken for the whole checklist** - prevention: each stream shows its own "X of Y"; recovery: the blocked apply links straight to the missing stream.
- **A unit mix-up makes the buffer look safe** - prevention: one unit everywhere (metres), with the hive distance converted and labelled; recovery: the spray card repeats both numbers in metres.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - "can my farm be a good home for bees?"
- **During:** careful attention at the spray decision, where hive proximity makes the consequence feel real.
- **After:** quiet pride when the audit passes and the premium appears on a sale; honesty, not shame, after a suspension.
- **Peak and ending:** the audit verdict is the peak; the premium line on a settlement ticket is the ending. Remove any feeling that the certificate is a cosmetic badge.

## Juice and feedback moments

- **Checklist row completes** (level 1): the row ticks and the stream counter increments with a short "what this counts for" line; reduced motion: instant tick; sound: none.
- **Buffer ring on the map** (level 1): the distance ring is labelled in metres when a hive or field is focused; reduced motion: the same static ring; sound: none.
- **Audit verdict** (level 2): the audit panel settles on pass or suspend with the reason and next step; reduced motion: final state with a highlight; sound: soft chime, opt-in.
- **Premium applied at sale** (level 2): the premium line appears on the ticket beside the records that support it; reduced motion: static line; sound: none.

## Open questions

- Should the buffer ring be visible by default or only while a spray is being planned?
- Which stream do students neglect first - habitat work or spray records - and should the checklist order change?
- Is a per-stream audit chance understandable, or does the card need one combined risk number?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the two evidence streams: habitat work and low-drift spray practice.
- [ ] Buffer distance is visible on the map and as text, in one unit.
- [ ] A risky spray warns before commitment and names the hazard.
- [ ] The premium appears only with complete records and eligible outlets, with a reason when absent.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] The fee and obligations are shown before applying.
- [ ] Duplicate applications never charge twice.
- [ ] Field, work kind, drift class and product are picked from lists; area and wind are bounded and unit-labelled; buffer distance is computed and read-only.
- [ ] Apply and each ticket end in an in-dialog receipt showing the stream counts and the buffer status at that moment.
- [ ] An unknown buffer reads "not checked", never zero risk, and each stream shows its own count.
- [ ] At 360 px the checklists and map text list do not overflow horizontally, and axe is clean with the ticket form open.

## Core dependencies (out of scope)

- Habitat accounting, drift decisions, buffer thresholds and premium settlement are core-owned (`certifications.ts`, `spray-ticket-terms.ts`); the UI presents the decisions and evidence.
- Hive health and pollination yield effects are engine mechanics (`bees.ts`, `agronomy.ts`); the UI links to them but does not promise a yield increase from the badge alone.
