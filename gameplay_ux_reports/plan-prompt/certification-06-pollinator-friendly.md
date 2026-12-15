# Pollinator-friendly certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-06-pollinator-friendly.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Pollinator Friendly appears as a row in the Certification desk table, the Apiary desk shows hives with drift geometry and pollination overlap, the sprayer hygiene card publishes the label buffer and the distance to a sensitive site, and the pest triage warns about spraying at bloom near hives, but there is no pollinator certification card, no two-stream Habitat/Spray-practice checklist, no habitat map layer or buffer ring, no spray-ticket form tied to the claim, and the premium is only reported inside a sale result.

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
| Pollinator terms visible (6%, 1,000¢/ac, 1 record, 15% audit) | partial | partial | partial | catalog `certifications.json:127-150`; credentials table `certification-desk.tsx:920-1000`; slice `observe-views.ts:1609-1645` |
| Two evidence streams with separate checklists | no | no | no | the program has one annual record requirement (`certifications.json:135`); no habitat or spray checklist exists |
| Habitat work recorded with field, kind, area, evidence | no | partial | partial | only `log_certification_record` (`tools/registry/certification.ts:257-390`), not curated; pollinator gate reads covered crop habitat `certifications.ts:495-510` |
| Low-drift spray ticket with drift class, wind, buffer | partial | partial | no | sprayer label pre-flight `sprayer-hygiene-card.tsx:160-205`; ticket terms include `bufferM` (`spray-ticket-terms.ts:37`, `:85`); no certification record link |
| Buffer distance visible and labelled | partial | partial | no | `bufferM required · distance to sensitive site` (`sprayer-hygiene-card.tsx:183-189`); published by `observe.ts:428-429`; no map ring |
| Habitat map layer with text list | no | no | no | no habitat layer in `_astro`; apiary siting tab lists hives only (`apiary-desk.tsx:32-38`) |
| Spray-safety warning before a risky spray | partial | partial | no | bloom/hive warning copy `pest-triage-wizard.tsx:199-200`; expired pollinator notice suggestion `suggestions.ts:340-350` |
| Drift geometry near hives | partial | partial | no | hive drift factor, nearest target km and basis `apiary-desk.tsx:778-805`; parsed `apiary-plan.ts:189-200` |
| Hive/pollination context | partial | yes | partial | pollination tab `apiary-desk.tsx:940`; `pollinationRows` `apiary-plan.ts:527`; no modelled supply pressure note `:569` |
| Apply with fee and dated status | partial | partial | partial | curated action `action-catalog.ts:1125-1129`; fields `action-fields.ts:847-863`; engine `tools/registry/certification.ts:82-250` |
| Audit window, result, suspension | partial | partial | no | audit badge only `certification-desk.tsx:981-985`; seeded schedule `tools/registry/certification.ts:40-75`; reinstatement `observe-alerts.ts:760-765` |
| Premium only with complete records and eligible outlet | partial | partial | partial | sale resolution `certifications.ts:1050-1200`; result only `market-channels.ts:1354-1362`, `markets-tool-sell-spot.ts:926-936` |
| No-premium reason before commitment | no | no | no | withheld reason exists only in the result `certifications.ts:1188-1200` |
| Apply/ticket receipts with stream counts and buffer | no | no | no | receipt stage exists (`action-dialog.tsx:86-90`); no pollinator content |
| Guided card / habitat step / records reminder | no | no | no | `suggestions.ts` has only the expired-notice tip; no pollinator certification entry |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No pollinator card. The program lives only as a credentials-table row (`certification-desk.tsx:960-994`); there is no stream checklist, buffer rule, audit panel or next action.
- The two evidence streams are not modelled in the UI at all. The catalog demands one annual record (`certifications.json:135`) and the engine checks covered-crop habitat (`certifications.ts:495-510`); the prompt's Habitat/Spray split needs two projections before it can be honest.
- The buffer is a number in a spray card, not a place. `sprayer-hygiene-card.tsx:183-189` prints metres required and metres to a sensitive site, and `observe.ts:428-429` publishes both, but no map layer draws a ring, and the apiary siting tab has no hive coordinates or buffer list.
- The spray decision and the certification are disconnected: the label pre-flight exists, but there is no `Log ticket` that files a spray-practice record, and no form links a drift class, wind and buffer to the claim.
- An unknown buffer is not treated as risk: the card prints `distance Not published` as plain text (`sprayer-hygiene-card.tsx:186-188`), not as "not checked - hive location unknown" holding the spray at amber.
- The premium has no pre-sale story. It is resolved inside the sale (`certifications.json` channel scope plus `certifications.ts:1050-1200`) and only reported in the result (`market-channels.ts:1354-1362`), so a missing line has no reason.
- The claim's limits are not stated. The catalog says "No apiary-standing effect is simulated" (`certifications.json:148-149`) and the apiary desk says no modelled supply pressure (`apiary-plan.ts:569`), but the certification row repeats neither, so a student may read the badge as hive health or yield.
- No Guided card, habitat step or records reminder; the only pollinator nudge is the expired notice (`suggestions.ts:340-350`).

## Proposed UX

- **Pollinator-friendly card** in the Certification desk and linked from the Apiary desk header: badge, `6% premium`, `1,000¢/acre`, audit chance, status and one next action; a one-line honest scope note "The badge earns a buyer premium from habitat and spray records; it does not by itself raise hive health or yield."
- **Two-stream checklist**: `Habitat` rows (work kind, field, area, date, evidence) and `Spray practice` rows (ticket, drift class, wind, buffer, date), each with its own `X of Y` and complete/missing chip; the apply step names the incomplete stream and links to it.
- **Habitat map layer**: flowering areas, hives and the buffer ring with a legend and a text list of the same rows; selecting a field filters the checklist.
- **Spray safety card** before confirm: wind, drift class, product bee hazard, buffer distance and the verdict (`safe window`, `risky - choose a low-drift window`, `not checked - hive location unknown`), with named alternatives; the risky path requires an explicit acknowledgment.
- **Spray ticket form**: field from the field list (crop and hive distance shown), product and drift class from fixed lists, wind bounded and defaulted from weather, buffer computed read-only; the ticket receipt shows the stream it counted and the buffer at that moment.
- **Application summary**: fee total, both streams, audit chance and the buffer rule in plain language before Apply.
- **Sale preview**: base price, pollinator premium line only when both streams and buyer eligibility pass, and a reason line naming the missing stream or the ineligible outlet.
- **Primary flow:** open the pollinator card -> do one habitat row -> plan a spray and read the buffer verdict -> log the ticket -> watch both streams fill -> apply with the summary -> check the audit -> sell with the premium line.

## Data and server needs

- Project the two evidence streams separately: habitat records and spray-practice records with their kinds, fields, days and evidence from the certification application (`certifications.ts:598-630`), instead of one annual count.
- Publish hive locations (or an explicit "not located") and the computed buffer distance per field so a ring can be drawn honestly (`observe.ts:428-429` already carries `bufferM` and `distanceToSensitiveM` for the label seam).
- Expose the drift geometry per hive (`apiary-plan.ts:189-200`; `apiary-desk.tsx:778-805`) beside the field being sprayed, not only on the apiary tab.
- Curate a spray-ticket record action that files a `log_certification_record` with a spray kind, field, day and evidence from the completed spray (`tools/registry/certification.ts:257-390`).
- Pre-sale eligibility and withheld reason from `resolveCertificationSale` (`certifications.ts:1050-1200`).
- Surface the seeded audit schedule and next audit day (`tools/registry/certification.ts:460-472`) and type the `credentials` slice (`protocol.ts:1410`).
- Keep the engine's not-modelled facts in the certification view (no apiary-standing effect, `certifications.json:148-149`; no per-stream audit chance unless the engine adds one).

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
- [ ] Buffer distance is visible on the map and as text.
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
