# Soybean aphid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-02-soybean-aphid.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the aphid profile, its $22/acre spray, 80% efficacy, 20% maximum loss and the beneficial catalogue are all projected and drawn in the Pest desk, but the beneficial population is never measured, the spray never warns what it does to allies, and the 420-degree-day band and resistance delta are missing from the decision.

## What the prompt asks for

- Aphid pressure legible early, when it is still cheap to act, with a field health card chip and an Inbox alert.
- The economic threshold taught through real crop value, so "spray because bugs" becomes "spray because it pays".
- Beneficial insects as a visible, usable ally: lady beetles, lacewings, parasitic wasps and predatory mites each with a role, availability and cost.
- Resistance growth from repeated same-mode sprays, visible before the next spray.
- An untreated outbreak that reduces real yield or grade, with the loss following the lot to the buyer.
- The 420-degree-day band labelled advisory, never a settled loss.
- A spray preview that states the beneficial harm share ("-18% of your lady beetles"), a receipt that repeats it, and a suggestion card ("Beneficials are holding - wait?").
- Unscouted counts read "not counted", never 0; unavailable species are disabled with a written reason.
- No species id, tool name or JSON on the tray, drawer or receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Aphid pressure on a soybean field | partial | partial | no | `crop-plan.ts:201` chip; one first-match profile from `observe-alerts.ts:3997` |
| Pressure vs threshold | partial | partial | no | `pest-desk.tsx:1649` ThresholdMeter; `pest-desk.tsx:1528` says economic threshold is elsewhere |
| $22/acre, 80% efficacy, 20% max loss | yes | partial | no | `pest-desk.tsx:1348`; `pest-plan.ts:1387-1408`; profile `pests.ts:354-367` |
| Beneficial species with role and cost | partial | partial | no | `pest-desk.tsx:718-787`; `pest-plan.ts:893-927`; catalogue `beneficials.ts:24-58` |
| Beneficial population measured | no | no | no | no count in `protocol.ts:3146-3165` or `observe-alerts.ts:3997` |
| Suppression shown on pressure | no | no | no | `protectionCompare` only names release efficacy (`pest-plan.ts:1418-1429`) |
| Beneficial harm warning on spray | no | no | no | spray fields `action-fields.ts:553-560`; no harm field in `protocol.ts` |
| Resistance before a spray | partial | partial | no | `pest-desk.tsx:1595-1628`; history `:1749` |
| 420-degree-day advisory | partial | partial | no | `pest-desk.tsx:1548-1555`; `:444-461` |
| Harvest attribution beside settled grade | partial | partial | partial | `pest-desk.tsx:463-591`; `harvest-attribution.ts:241` |
| Loss priced at every outlet | partial | yes | partial | `lot-quality.ts:149-160`; `settlement-preview.ts:387` |
| Suggestion card for beneficials | no | n/a | no | `suggestions.ts:163-176` only emits a generic "Scout the field" |
| Receipt with pressure and beneficial deltas | no | no | partial | `action-dialog.tsx:883-990` |

Legend: yes = the surface exists and shows the value; partial = something is shown but it is incomplete, mislabelled or not the value the decision needs; no = nothing player-facing exists. Guided Farm = `/game` desks and cards; Manual = `/play` tool browser and forms; AI cockpit = `/ai` run log plus the RunDetail decision trace (`RunDetail.tsx:580`).

## Gaps

- **No beneficial population exists to read.** The field observation projects pest pressure and resistance only (`observe-alerts.ts:3997-4055`); release records are history, not a live count. The prompt's "not counted, never 0" rule cannot be honoured because nothing is ever counted.
- **The ally comparison is not pest-aware.** `beneficialComparison` defaults to parasitic wasp vs lacewing (`pest-plan.ts:940-967`), but the wasp targets corn rootworm, not aphids; the aphid player sees an irrelevant species as the headline comparison while lady beetles (35%, $18/ac) are the best aphid ally (`beneficials.ts:25-34`).
- **Suppression is never applied to the bar.** The compare card names release efficacy (`pest-plan.ts:1418-1429`) but the pressure bar and the "wait" estimate never show the suppressed value, and the engine floor (beneficials alone cannot push pressure below 40%, `beneficials.ts:66`) is invisible.
- **No beneficial-harm preview.** The engine computes a suppression multiplier per pest (`beneficials.ts:360-380`) but the spray form (`action-fields.ts:553-560`) and the compare never state what a spray removes.
- **The release action is detached from the card.** Planner rows have no Release button (`pest-desk.tsx:735-780`); the compare opens `release_beneficials` with only `field_id` prefilled (`pest-desk.tsx:1364-1375`), so the species named can differ from the species released.
- **The bloom hazard is a late red line, not a decision input.** `bloomSprayHiveRisk` appears only in the Compare view (`pest-desk.tsx:1580-1585`) after the options are already priced.
- **The 420-DD band is a percentage of threshold in prose.** No accrued-vs-threshold bar, no projected date, no text summary, and the advisory box depends on a record carrying a GDD field (`pest-desk.tsx:287`).
- **Pressure units differ across surfaces.** `0.34 / 0.18` on the field chip (`crop-plan.ts:222`), `0.3 vs threshold 0.2` on the stand card (`field-stand-card.tsx:386`), `34%` in the drawer (`pest-desk.tsx:83`).
- **Alert copy contains tool names** (`pests.ts:783`) and AlertRow offers "Open spray_field" (`game-ui.tsx:101-113`).
- **Harvest attribution cannot show grade.** The lot table drops the parsed grade (`harvest-attribution.ts:144`) and shows only lot, field, product, quantity, moisture (`pest-desk.tsx:487-509`).

## Proposed UX

- **Field chip.** "Aphids 34% - Watch" with a small lady-beetle glyph and the number of active releases, opening the aphid drawer.
- **Aphid drawer, one decision at a time.** Header: soybean, stage, pressure 0-100 with threshold notch. Below it a two-line "what this means": "At this pressure, untreated loss is up to 7% (estimate). Spray pays above pressure 18."
- **Beneficial tray as cards, not a table.** Lady beetles `35% suppression · $18/ac · 30 days`, Green lacewings `30% · $22/ac · 35 days`. Each card has a Release button prefilled with the species and field, a "what it eats" line, and an availability state with its reason ("arrives day 6", "cap 4 of 6 reached").
- **Suppression preview.** Beside the pressure bar, a ghost segment "beneficials could hold this at 42% (estimate)" and, for the spray, "this pass removes up to X% of that suppression".
- **Bloom guard.** Before the spray, a sentence with the hive count: "Flowering now and 3 hives nearby - a bloom spray can cut your bee set."
- **Resistance row.** Fresh / Watch / Reduced / Resistant with the last mode and day and the sentence "two same-mode sprays - rotate or release instead".
- **Primary flow:** field chip -> drawer -> choose Release or Spray -> form (species or product, acres bounded, machine) -> Review `Release lady beetles on 30 ac - $540 - no resistance cost` -> receipt with pressure before -> after, suppression before -> after and cash line -> "Do another / Done".
- **Suggestion card.** "Beneficials are holding - wait?" when suppression is high, with Wait and Release buttons; "Aphids are past the threshold - treat or release within 5 days" otherwise.
- **Empty state.** "No soybean field scouted yet - scout to start an aphid watch."

## Data and server needs

- Project active beneficial releases per field with species, efficacy, expiry and suppression factor (`activeBeneficialReleaseView`, `beneficials.ts:250-280`) into `PestDeskView` or the field observation.
- Publish the aphid suppression factor (`beneficialFieldFactor`, `beneficials.ts:283-307`) and the 40% floor as an estimate.
- Publish the economic threshold and preventable loss (`pestTreatmentDecision`, `pests.ts:1053-1110`).
- Publish a spray-to-beneficial harm share per product, or an explicit "not modelled" statement - the engine has the suppression inputs but no per-product kill share.
- Publish degree days accrued against the 420 threshold, and the leaf-wetness-independent insect growth note.
- Prefill `beneficialId` and `field_id` from the tray card into `release_beneficials`.
- Keep unscouted beneficial values absent (or `null`), never zero, and render them "not counted".

## Accessibility

- Keyboard path: field chip -> tray card -> Release -> form -> Review -> receipt; focus enters the drawer and returns to the chip on close.
- Species cards use the species name as the accessible name and include the target in words ("Lady beetles - eat aphids").
- Status is icon + word + bar pattern; the resistance meter keeps its sr-only meter (`pest-desk.tsx:1727-1744`).
- Counts are integers with the unit ("4 releases", "30 days"); costs use `$` and `/acre`.
- Reduced motion: the suppression ghost and pressure delta appear as static text.
- 360 px: tray cards and compare stack in one column; the pressure bar keeps its text value; 44 px targets on Release.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a field once and knows a pest can reduce yield.
- **Likely misconception:** a spray always helps. The compare must show $22/acre, 80% efficacy and the beneficial-harm cost beside the free Wait and the release option.
- **First success:** scout a soybean field, see lady beetles in the tray, and choose release or spray with the trade-off shown.
- **Teaching order:** pressure bar and Scout -> threshold -> spray versus beneficials -> resistance.
- **Safe practice:** a rejection is specific and recoverable, and a weather-washed spray is reported with a re-spray option.

## Usability risks

- **Knocking out the beneficials holding the aphids** - prevention: the harm share appears before confirmation with its base ("-18% of your lady beetles"); recovery: the tray explains what each species eats and what is still active.
- **Spraying when suppression is high** - prevention: the suggestion card asks "Beneficials are holding - wait?"; recovery: an optional guard can refuse the spray and point to Release.
- **Treating the degree-day percentage as money** - prevention: the band is tagged advisory and never drawn as dollars; recovery: only harvest attribution shows bushels and dollars.
- **Repeating one mode without noticing** - prevention: the resistance row and the rotate note appear before the next spray; recovery: history shows the mode sequence.
- **A disabled Release with an invisible reason** - prevention: the card reads its block in text ("cap reached", "species unavailable until day 6"); recovery: the card links to Spray or Wait.
- **A beneficial count shown as 0 when it was never measured** - prevention: unscouted reads "not counted - scout to measure"; recovery: Scout refreshes and the suggestion re-evaluates.

## Emotional experience and pacing

- **Before:** curiosity and a little alarm at a canopy crawling with aphids.
- **During:** careful weighing - allies in the same rows, a cheap rescue, a long-term cost.
- **After:** pride when beneficials held the line, or a clear-eyed lesson when a spray backfired.
- **Peak and ending:** the choice in the aphid drawer is the peak; the harvest attribution beside the settled grade is the ending.

## Juice and feedback moments

- **Beneficial release** (level 2): the suppression ghost rises and the aphid pressure dips; reduced motion: static delta; sound: soft chime, opt-in.
- **Spray work order** (level 2): the ledger line and journal sentence post once with the beneficial-harm line; reduced motion: instant; sound: sprayer, opt-in.
- **Resistance meter** (level 1): segments advance with the same-mode count; reduced motion: same; sound: none.
- **Tray hover/focus** (level 1): each species expands to "what it eats" and release cost; reduced motion: same; sound: none.

## Open questions

- Do students trust a beneficial-first strategy before they have seen a spray fail?
- Is the lady beetle's role distinct enough from the parasitic wasp without a field guide?
- What share of the aphid loss should beneficials alone be able to prevent, given the 40% suppression floor?

## Acceptance criteria

- [ ] A student can diagnose an aphid outbreak and choose spray versus beneficials without JSON.
- [ ] The threshold decision shows cost ($22/acre), efficacy (80%), max loss (20%) and the expected trade-off.
- [ ] Beneficials visibly suppress pressure and sprays visibly harm them.
- [ ] The degree-day band is labelled advisory, never as cash.
- [ ] Resistance rises after same-mode sprays and is visible before the next spray.
- [ ] Loss reaches lot grade/yield and every sale outlet.
- [ ] Each rejection is specific and recoverable.
- [ ] An unscouted beneficial count reads "not counted", never 0; an unavailable species is disabled with its reason in text.
- [ ] No species id, tool name or JSON appears on the aphid drawer, tray or receipt; every species is named and described in words.
- [ ] Acres is a bounded whole number defaulting to the field, and the beneficial harm is a share with its base stated.
- [ ] Review repeats cost, beneficial harm and resistance, and the receipt settles the same lines.
- [ ] At 360 px no horizontal overflow, axe clean with the drawer open; a test names the beneficial-harm warning and the receipt stage.

## Core dependencies (out of scope)

- Aphid pressure math, the 420-degree-day band (advisory today), the threshold formula and the 40% beneficial suppression floor.
- Beneficial suppression values and a per-product beneficial kill share.
- Resistance constants and the harvest/settlement path.
