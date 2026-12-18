# Predatory mite release - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/beneficial-04-predatory-mite.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, with a premise mismatch - predatory mites are catalogued at 2,000¢/acre, 28 days and 0.25 efficacy, but they target **two-spotted spider mite**, an insect on soybean (`beneficials.ts:46-53`; `pests.ts:368-381`), not gray leaf spot, the corn disease the prompt asks for (`pests.ts:382-396`). No beneficial targets gray leaf spot at all: the Crop protection drawer for that profile shows a generic "Release beneficials" card with "No beneficial release profile is published for this crop yet" (`pest-plan.ts:1409-1416`), and opening it lists all four species, so a disease-motivated player can still release a wasp or lacewing on corn. Since the previous report the per-field active-release view has been projected into the protocol (`beneficials.ts:242-275` → `observe.ts:1290-1298` → `protocol.ts:3181-3190`), the planner now shows a per-species cap badge and a coverage marker on its target chips (`pest-desk.tsx:751-776`), the desk lists releases expiring within seven days (`pest-desk.tsx:704-721`), and the release dialog gained Review and Receipt stages (`action-dialog.tsx:470-560`). Still missing: a disease-specific card, a `Living control (disease)` label, the lowest-band framing with provenance and floor, a fungicide comparison with residue and duration, severity history with distinct "held steady" versus "improved" copy, a block on a missing severity reading, and a Health tab. Newly found this run: the 25/28-day window can be cut at day 365, the cap copy claims per-field scope while counting farm-wide, and a beneficial lot is consumed in addition to the cash charge.

## What the prompt asks for

- Mites presented accurately: gray leaf spot (a disease, not an insect), 2,000¢/acre, 28 days, provisional 0.25 efficacy (the lowest band).
- The difference between pest control and disease pressure management taught without pretending the mite is a fungicide.
- The lower efficacy made honest: the band, the suppression floor and a recommendation to scout more often.
- The 28-day window, cap, duplicate rule and expiry kept visible.
- Comparison with a fungicide on cost, duration, residue and expected effect.
- The release linked to disease severity readings and harvest quality.
- A "Leaf spots in Field 4" card under disease pressure (not the pest list), a planner explaining the living-control option, a countdown card and an expiry reminder.
- Manual: Shop → Field supplies → Beneficials, field Health tab with disease severity and release history, More Tools entries.
- A staged dialog: field picker from the disease card showing gray leaf spot severity, read-only acres, an optional lot only when a beneficial lot exists, the total ("2,000¢/acre x 25 ac = 50,000¢"), the 28-day expiry, the cap meter and a line that the band is lower than the fungicide beside it.
- A disease pressure card with severity, spread trend and affected area, visually and verbally separate from the insect pest card; a treatment comparison labelled `Living control (disease)` versus fungicide with cost, duration, band, residue notes and a "best when" line.
- An active card with species, target disease, days remaining, band and scout action; a history table with expired rows and observed severity change.
- Before commitment: total, the lower band with provenance, the window and the fungicide comparison. After: ledger line, badge, journal entry and a scouting reminder scheduled before expiry because the effect is subtle.
- Honest outcome copy: "Severity held steady" and "Severity improved" distinct; a flat result never rounded up to a win.
- Cap, duplicate and cash rejections specific and non-destructive; expired releases stay visible with the observed outcome.
- A receipt (species, field, target disease, total, expiry, release id, or "nothing charged") and the deal line "25 ac x 2,000¢ = 50,000¢ - gray leaf spot - expires day 212" beside the fungicide line.
- Unlock with the first gray leaf spot finding; first use guided and explicitly framed as lower efficacy; later learning when it is worth it (early, low severity, resistant varieties, organic goals); the certification goal links to the organic and pollinator-friendly journeys.
- Failure paths: no gray leaf spot ("No disease pressure found; scout again if leaves changed"), wrong field, cap, duplicate, no cash, expired - each naming the field and next step.
- Accessibility: disease and pest panels distinguished by headings and text, "provisional 0.25" with a source line and floor explanation, real headers and tabular units, severity bars with text values, chart alternatives, reduced motion, Escape with a discard guard, 360 px stacking, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mite offered with target, 2,000¢/acre, 28 d, 0.25 | partial | partial | no | planner `pest-desk.tsx:739-758`; profile `beneficials.ts:46-53`; target is spider mite `pests.ts:368-381` |
| Disease (gray leaf spot) as the target | no | no | no | no beneficial targets `gray_leaf_spot` `pests.ts:382-396`; generic release card `pest-plan.ts:1409-1416` |
| Disease card separate from the insect pest card | no | no | no | one `Pest & scouting records` list `pest-desk.tsx:348-391`; kind badge only `pest-desk.tsx:1529` |
| "Living control (disease)" label | no | no | no | release card reads `Release Predatory mites` `pest-plan.ts:1418-1429`; no disease wording |
| Lower band with provenance and floor explained | no | no | no | bare `25% efficacy` `pest-desk.tsx:746-750`; floor `beneficials.ts:62-63`; provenance unused `beneficials.ts:231-240` |
| Fungicide comparison with residue | partial | no | no | generic spray card `pest-desk.tsx:1574-1604`; `protectionCompare` `pest-plan.ts:1378-1442`; no residue or duration rows |
| Severity reading and spread trend | partial | partial | no | one `pestPressure` profile `pest-plan.ts:1271-1274`; no spread trend or history |
| Missing severity blocks the release | no | no | no | all fields offered `entity-options.ts:175-176`; refusal only at `beneficials.ts:143-147` |
| "Held steady" versus "improved" outcome | no | no | no | no severity history or outcome strings in `pest-desk.tsx` |
| Active card with target and days left | no | partial | no | record `field-state.ts:282-289`; served view unrendered `protocol.ts:3181-3190` |
| History table with expired rows | no | partial | no | no history table; records list only `pest-desk.tsx:348-391` |
| Scouting reminder before expiry | partial | partial | no | 7-day list `pest-desk.tsx:704-721`; engine alert `observe-alerts.ts:1145-1163` |
| Cap / duplicate / cash explained | partial | partial | no | `field-work.ts:1745-1758`, `beneficials.ts:148-174`; `language.ts:12,56,61` |
| Harvest link | partial | partial | no | `harvest-attribution.ts:180-214`; no release link |
| AI release paired with the disease reading | no | no | partial | tool names only `decision-trace-panel.tsx:86-103` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- (new, and the premise of the prompt) The mite is not a disease control. `BENEFICIAL_PROFILES.predatory_mite` targets `two_spotted_spider_mite` (`beneficials.ts:46-53`), which `PEST_PROFILES` defines as `kind: 'insect'` on soybean (`pests.ts:368-381`). Gray leaf spot exists as a corn disease profile (`pests.ts:382-396`) with no beneficial targeting it, so the prompt's central lesson - disease management versus pest control - cannot be exercised with this release at all.
- The compare drawer for gray leaf spot still offers a release: `protectionCompare` pushes a `Release beneficials` option with "No beneficial release profile is published for this crop yet" (`pest-plan.ts:1409-1416`), and `OptionCard` wires it to the release action (`pest-desk.tsx:1465-1470,1368-1385`). The form then lists all four species (`entity-options.ts:234-240`); on corn the wasp or lacewing is accepted because corn has rootworm, even though the player came from a disease card. The mite itself is refused on corn (`beneficials.ts:143-147`).
- Disease and insects share one surface: gray leaf spot sits in the same `Pest & scouting records` list (`pest-desk.tsx:348-391`, `PEST_KIND` at `54-55`) and the same Crop protection drawer (`pest-desk.tsx:1390-1664`) as aphids and rootworm; the only distinction is a small kind badge (`pest-desk.tsx:1529`).
- The release card never says the target is a disease, and cannot: `protectionCompare` labels it `Release ${name}` (`pest-plan.ts:1418-1429`) and the only disease-targeted beneficial does not exist.
- The lower band is not framed: the planner prints `25% efficacy` like the others (`pest-desk.tsx:746-750`), with no "lowest band" or floor explanation (`beneficials.ts:62-63`). For 0.25 the residual is 0.75, well above the 0.4 floor, so floor copy would overstate the effect.
- No fungicide comparison: the spray card is generic (`pest-desk.tsx:1574-1604`) with no residue note, no duration in weeks and no "best when" line; the prompt's mite-versus-fungicide trade-off is not represented.
- No severity history or honest outcome strings: the desk has no table of prior readings, so "Severity held steady" versus "Severity improved" cannot be produced; the flat-result risk is unaddressed (`harvest-attribution.ts` sums reported factors, not a severity series).
- A missing severity reading does not block anything: the field picker lists all fields (`entity-options.ts:175-176`) and the refusal happens at the tool with a crop code, not a severity code (`beneficials.ts:143-147`; `language.ts:650-651`).
- The release state cannot carry target, days remaining or suppression (`field-state.ts:282-289`); (fixed at the data layer) the engine view (`beneficials.ts:242-275`) is now served via `protocol.ts:3181-3190`, but `pest-plan.ts:840-876` ignores `releases`, so the UI is unchanged.
- No Health tab: the field desk groups disease under `Pest & weeds` hints (`field-desk.tsx:88-104`), not a separate health surface as the prompt assumes.
- No history table and no re-release row for expired mites; the seven-day list (`pest-desk.tsx:704-721`) is the only reminder beyond the three-day engine alert (`observe-alerts.ts:1145-1163`).
- The lot picker offers every inventory lot (`entity-options.ts:352-372`), missing acreage reads as 0 in the triage preview (`entity-choices.ts:59`), and (new) a matching beneficial lot is auto-consumed *in addition to* the cash charge when no lot is picked (`beneficials.ts:155-167,185-198`).
- (new) The cap copy says "Cap reached for this field" while counting releases across the farm (`pest-desk.tsx:751-757,777-781`; `pest-plan.ts:902-925`).
- (new) The 28-day window can be silently truncated at day 365 (`beneficials.ts:183`; same-year rule `beneficials.ts:73-84`) while the planner prints "28 d" (`pest-desk.tsx:746-750`).
- (new) The "· released" coverage marker cannot light because release targets are species links, not pest ids (`pest-plan.ts:610-628,910-916`; `records.ts:170-186`).
- (new) The "Plan a release" rows are inert (`pest-desk.tsx:739-784`), and the release action is filed under the `animals` verb (`action-catalog.ts:1015-1025`).
- The organic/pollinator-friendly cross-link is only a More Tools/desk group (`office-dialog.tsx:216-221`), not a contextual link from the mite planner.

## Proposed UX

- **If the goal is the prompt's lesson**: either retire this prompt or re-target it. A disease-targeted beneficial needs a core profile whose target is a disease id, and the release must be offered from a disease card, not from the insect list. Until then, the honest UI is to keep the mite on two-spotted spider mite and rename the feature.
- **Disease pressure card** above the pest list, headed `🍂 Gray leaf spot · disease · Field 4`, with a severity bar and text value, a spread-trend word only when two readings exist, affected acres, and one `What can I do?` action. A sibling `Insects` card keeps aphids, rootworm and spider mite separate, with a one-line explainer: "Diseases are managed with fungicides or resistant varieties; insects with beneficials or sprays."
- **Treatment comparison** labelled in words: `Living control - Predatory mites` versus `Fungicide` versus `Wait and re-scout`, with cost, duration, band, residue note (`residue: none claimed - read the label`) and a "best when" line - only once a disease-targeted beneficial exists.
- **Release dialog**: `Field 4 · soybean · 25 ac`, `2,000¢/acre x 25 ac = 50,000¢`, `Target: two-spotted spider mite (insect)` or the disease target once real, `Expires day 212 (28 days, or day 365 late-season)`, `0.25 efficacy · provisional estimate · lowest band · some pressure may remain`, `1 of 6 releases used`, and a comparison line with the chemical alternative.
- **Scouting reminder** scheduled before expiry: `Mites expire in 4 days - scout the leaves to see whether pressure held`.
- **Outcome copy**: after the next reading, `Pressure held steady (0.32 → 0.32)` in a neutral tone or `Pressure improved (0.32 → 0.24)` with a single check; never an up-arrow on a flat number. Use "pressure", not "severity", while the target is an insect.
- **Active card and history**: `Predatory mites · Field 4 · two-spotted spider mite · 12 of 28 days left · band (provisional) · Scout`, then a history row with released, expired, paid and the observed pressure.
- **Empty state**: "No living controls active on this field. Mites target two-spotted spider mite - an insect - for 28 days."
- Primary flow: scouting/alert → pest or disease card → comparison → field with a reading → total, expiry and band note → confirm → receipt → active card → reminder → scout → steady/improved label.

## Data and server needs

- Decide the target: if the prompt stands, add a disease-targeted beneficial profile and a disease id in `BENEFICIAL_PROFILES` (`beneficials.ts:21-54`); if not, retire the gray leaf spot framing and keep the spider-mite feature honest.
- Render `desks.beneficials.releases` (`protocol.ts:3181-3190`): fieldId, targetPestIds, daysRemaining, suppression.
- Publish the reading with its day and value per field so a trend and a steady/improved label can be derived honestly (`pest-plan.ts:1271-1274` reads a single pressure).
- Expose the chemical alternative as a named treatment with cost, duration, band and residue fields, not only the generic spray cost (`pest-plan.ts:1378-1442`).
- Publish the provisional band and provenance id on the catalogue profile (`beneficials.ts:231-240`; `observe.ts:363-374`).
- Carry cost, acres and expiry on the release record (`field-state.ts:282-289`; `field-work.ts:1771-1795` already returns them).
- Block a release when the field has no reading, with a field-level reason from the server, instead of a generic crop code (`beneficials.ts:143-147`).
- Filter `lotId` to beneficial lots or hide it (`entity-options.ts:352-372`), and state whether the lot replaces or adds to cash.
- AI cockpit: per-call results and a pressure series, so the model's release sits beside the later reading.

## Accessibility

- Disease and pest panels are distinguished by headings and text, not colour alone (and not only by the small kind badge).
- The efficacy band is shown as "provisional 0.25" with a source line and a short floor explanation that matches the 0.75 residual.
- Tables have real headers and tabular numbers with units; severity bars carry text values; any chart has a data-table alternative. The pressure meter already has `role="progressbar"` and `aria-valuetext` (`pest-desk.tsx:1696-1714`).
- Reduced motion removes pulses and bar animations; the steady/improved label is text.
- Escape closes the planner and release dialogs with a discard guard (`action-dialog.tsx:262-271`); focus returns to the disease card.
- At 360 px the disease card, comparison table and dialog stack with no horizontal overflow; the Release button and field picker keep 44 px targets; axe clean with the dialog open. This was not runtime-verified in this audit.

## Player mental model and learnability

- **Prerequisites:** the student knows leaf spots signal a disease and that fungicides are one response.
- **Likely misconception:** beneficials are insects that eat pests. The current mite is exactly that - it eats another mite - so any copy implying it manages a disease would be false. If a disease-targeted living control is added, the disease card must be visually and verbally separate from the insect card.
- **First success:** see a two-spotted spider mite reading, compare mites with a spray, release on a soybean field and watch pressure stabilise.
- **Teaching order:** insect versus disease, the lower provisional band, the 2,000¢/acre total, the 28-day window and extra scouting.
- **Safe practice:** the first use is guided and explicitly framed as a lower-efficacy option, with the organic journey linked.

## Usability risks

- **Expecting mites to treat leaf spots** - prevention: the release is offered from the profile it actually targets, and the label names the target; recovery: the comparison names the target.
- **Releasing a wasp from a disease card** - prevention: a disease card never opens a species picker without a disease-targeted species; recovery: the refusal explains the target mismatch and offers a scouting action.
- **Rounding a flat result up to a win** - prevention: "held steady" and "improved" are distinct strings and the bar carries the text value; recovery: the history row keeps the observed value.
- **Disappointment at low efficacy** - prevention: the 0.25 band is shown with provenance and the floor explained; recovery: a scouting reminder is scheduled before expiry.
- **A missing reading read as healthy** - prevention: an unpublished reading says "not available" and the release is blocked; recovery: "Scout field health" refreshes the reading.
- **The chemical read as the only real option** - prevention: the comparison shows residue and duration honestly; recovery: the "best when" line names early, low-severity cases.
- **Paying cash and losing a lot** - prevention: the lot section says what will be consumed; recovery: the receipt itemises both.

## Emotional experience and pacing

- **Before:** concern - spots are spreading, or mites are on the leaves.
- **During:** careful, patient management with modest expectations.
- **After:** honest calm - stabilised is a result, not a failure.
- **Peak and ending:** the follow-up reading is the peak; the harvest-quality link is the ending. Remove hype - the mite must never be sold as a fungicide.

## Juice and feedback moments

- **Release confirm** (level 2): the active badge appears with the 28-day expiry date; reduced motion: instant badge; sound: none.
- **Follow-up reading** (level 2): the pressure bar updates with an explicit steady/improved label and the before → after numbers; reduced motion: instant bar; sound: none.
- **Comparison with the chemical option** (level 1): cost, duration, band and residue line up side by side; reduced motion: the same table; sound: none.

## Open questions

- Will students accept a lower-efficacy living control, or always pick the chemical?
- Does the insect-versus-disease distinction land without a tutorial sentence - and should this feature teach it at all if the mite targets an insect?
- Is a 28-day window right for the target this release actually has?

## Acceptance criteria

- [ ] A student can tell what the mite actually targets - and that it is not a disease while the profile targets an insect.
- [ ] The efficacy band is shown as provisional and lower than the chemical alternative, with provenance.
- [ ] The total cost and 28-day expiry are visible before confirmation, including any year-end truncation.
- [ ] Active releases and expired history are both inspectable.
- [ ] Cap, duplicate and cash errors are specific and non-destructive.
- [ ] The follow-up result distinguishes steady from improved.
- [ ] The release is linked to the harvest outcome in the journal.
- [ ] The dialog never presents the mite as a disease control or an insect predator incorrectly - the target words match the profile.
- [ ] The lower provisional band and the 28-day expiry are visible beside the chemical comparison before confirmation.
- [ ] A flat result is reported as "held steady", never as an improvement.
- [ ] A missing reading blocks the release with a visible reason and a scout action.
- [ ] At 360 px the disease card and dialogs do not overflow horizontally, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Disease-pressure modelling, suppression and harvest settlement are core-owned; the UI presents the provisional band and observed readings.
- A beneficial product row is needed for inventory-based purchasing; until then the release is cash-based and the lot behaviour must be explained.
