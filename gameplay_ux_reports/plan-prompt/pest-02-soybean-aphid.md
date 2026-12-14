# Soybean aphid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-02-soybean-aphid.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the scout and spray tools exist and the pest desk lists aphid records, but the beneficial-ally fantasy, the spray-versus-release comparison and the "did it pay?" harvest read have no player-facing surface.

## What the prompt asks for

- Make aphid pressure legible early, while it is still cheap to act.
- Teach the economic threshold and the crop value behind it, so "spray because bugs" becomes "spray because it pays".
- Make lady beetles, lacewings, parasitic wasps and predatory mites visible, usable allies that suppress the same aphid pressure.
- Show resistance growth from repeated same-mode sprays.
- Make an untreated outbreak reduce real soybean yield or grade, and make the loss follow the lot to the buyer.
- Keep the 420 degree-day band honest: a forecast, never a settled loss.
- Provide a field health card, aphid drawer, beneficials tray, treatment compare, resistance meter and harvest attribution.
- Provide an Inbox aphid alert, a "beneficials are holding - wait?" suggestion and a plan-queue chore.
- Provide a pest encyclopedia, field history, alert and automation entries.
- Show cost, window, PHI, resistance and beneficial-harm warnings before confirming a spray.
- Let the AI cockpit explain the beneficial-versus-spray choice.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Aphid chip on the soybean field card | no | no | no | Field tiles carry id, crop and acres only (`farm-board.tsx:176-238`); `selected-entity.tsx:13-42` prints one summary line |
| Scout soybeans, read pressure and beneficial counts | yes | yes | no | `Scout a field` chore (`action-catalog.ts:116-124`); `scout_field` returns weeds/insects/disease, `beneficialReleases` and `advice` (`field-work.ts:971-1022`); the AI cockpit cannot act (`AIScreen.tsx`) |
| Aphid profile: $22/acre, 80%, 20% max loss, 420 DD | partial | no | no | Profile chips show only a name plus a native `title` tooltip (`pest-desk.tsx:531-571`); the desk projection sends threshold and max loss, not cost, efficacy or degree days (`protocol.ts:986-998`, `observation.ts:840-873`) |
| Spray with cost/window/PHI/resistance preview | partial | yes | no | `Spray a field` chore (`action-catalog.ts:106-115`); generic form and dry-run (`action-dialog.tsx:84-227`, `249-382`); scout-freshness and resistance gates (`field-work-resistance.ts:118-273`) |
| Beneficial release action | no | yes | no | `release_beneficials` is registered (`field-work.ts:1723-1779`) but not in the guided action catalog; no tray exists |
| Beneficial-harm warning on a spray | no | no | no | Releases are documented as expiring on spray (`beneficials.ts:128-131`); the form shows no such line |
| Tank-mix +0.05 resistance warning | no | no | no | `tankMixIds` is a raw optional input; the increment is engine-only (`application-constraints.ts:1805-1826`) |
| Pressure gauge with threshold notch | partial | no | no | `ThresholdMeter` (`pest-desk.tsx:759-811`) over flat record scalars (`pest-plan.ts:145-190`); the threshold in the nested treatment object is dropped (`records.ts:149-165`) |
| Beneficials lineup with role and cost | partial | no | no | Releases card lists ids and day windows only (`pest-desk.tsx:573-623`); the species catalog is engine-side (`beneficials.ts:24-57`) |
| Treatment compare (spray/beneficials/wait) | partial | no | no | Triage wizard shows three value groups from reported records (`pest-triage-wizard.tsx:278-337`) |
| Resistance meter and same-mode count | partial | no | partial | `ResistanceHistory` (`pest-desk.tsx:717-729`, `859-930`); the cockpit groups only a `pest` tool domain (`decision-trace.ts:14-17`) |
| Bloom/pollinator caution | partial | no | no | The triage wizard adds a bloom note and hive awareness (`pest-triage-wizard.tsx:185-207`); the spray form itself says nothing |
| Harvest attribution and lot sale | partial | no | no | `pest-desk.tsx:396-524`; `FieldPerformanceCard` (`crop-desk.tsx:562-712`); attribution names causes, not a final loss (`harvest-attribution.ts:236-311`) |
| Aphid alert and "beneficials holding" suggestion | partial | no | no | Pest alerts become a generic Scout suggestion (`suggestions.ts:155-173`); no beneficial-first suggestion; alerts are read-only text (`journal-panel.tsx:346-360`) |
| AI decision trace for the beneficial choice | no | no | partial | `DecisionTracePanel` shows tool names and error codes only (`decision-trace-panel.tsx:163-238`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No aphid chip, pressure bar or beneficial indicator on the farm map or selected-entity card; the aphid problem is invisible until the Inbox reports a scout.
- The field observation publishes `pestPressure` (name, pressure, action threshold, degree-day share, provisional label) and `sprayResistance` (`observe.ts:869-918`), but no `src/_astro` component consumes either; the field desk hint cap of two per group (`field-desk.tsx:216-227`) can spend the pest group on `profileId` and `profileName`.
- The scout returns `beneficialReleases` from `activeBeneficialReleaseView` with species, targets, days remaining and the same suppression settlement uses (`beneficials.ts:250-279`, `field-work.ts:993`), yet the UI never shows suppression beside the pressure it is suppressing.
- No beneficials tray: the four species with their "what it eats", availability and $/acre (lady beetle $18, lacewing $22, wasp $26, mite $20, `beneficials.ts:24-57`) are not visible anywhere in the dashboard.
- Beneficial release is not a guided chore, so the resistance-safe option is strictly harder to reach than spraying - the opposite of the intended lesson.
- No pre-commit beneficial-harm line or tank-mix resistance warning; the only warning is the generic action hint (`hints.ts:7-13`).
- The treatment compare shows only values that happen to be on records; $22/acre, 80% efficacy and 20% max loss are never placed beside the wait option unless the record carries them.
- The threshold notch is often missing because the scout stores pressure in the observation and the threshold inside `treatment`, which record projection drops (`records.ts:149-165`).
- The 420-degree-day band is never drawn as progress, and the advisory styling is a small caption rather than a distinct visual class.
- Harvest attribution has no counterfactual bushel estimate, no settled grade side by side, and no link from an aphid factor to the lot's sale price at each outlet.
- No aphid-specific empty state, no threshold alert subscription, no automation guard such as "never spray when beneficial suppression is above X%".
- The AI cockpit has no aphid feed, beneficial overlay or spray-decision trace; `RunDetail` shows tool names only.

## Proposed UX

- **Soybean field card** (`selected-entity.tsx`): an **Aphid watch** chip row - bug glyph, status word, pressure mini-bar with threshold notch, and a lady-beetle glyph with a small suppression meter when releases are active. Clean field: "No aphid pressure reported - scout the canopy".
- **Aphid drawer** opened from the chip, with a header (field, soybean stage, acres, mode/autonomy badge) and three disclosure zones:
  - **Decide:** pressure gauge versus threshold; stage strip ("vegetative/flowering - vulnerable now"); weather line with leaf wetness and degree days; a dashed **Advisory** band showing 420 degree days with "forecast, not a loss estimate"; a one-line recommendation from the scout advice.
  - **Compare:** Spray ($22 × acres, 80% efficacy, resistance +, PHI, "ends active beneficial releases"), Beneficials (lady beetle 35% / $18 ac / 30 days, lacewing 30% / $22 ac / 35 days, with the suppression floor explained), Wait ("beneficials may hold it", up to 20% loss at full pressure). Each card previews the pressure bar and resistance segments; a "Why" expander shows preventable cents and net benefit as an estimate.
  - **Review:** resistance meter with mode history, active releases with days remaining, and harvest attribution split into "Estimated loss vs untreated: X bu" and "Settled grade / yield: Y".
- Add a **Beneficials tray** card to the pest desk and a `Release beneficials` guided action; each row is a button with species name, target guild, efficacy, $/acre, persistence and a short "what it eats" line.
- Add a **"Beneficials are holding - wait?"** suggestion when suppression is high and pressure is below threshold; its action opens the drawer on the Compare zone rather than spraying.
- Spray confirm keeps the existing `ActionDialog` but adds a pest header block: total cost, window, PHI/REI, resistance delta, beneficial-harm line and the pollinator note when the crop is in bloom.
- Post one journal sentence after a release or spray, and one Inbox letter on threshold crossing with Scout, Release and Treat buttons.
- Primary flow: field tile -> aphid chip -> drawer -> compare -> Release or Spray -> confirm -> journal -> harvest attribution -> sale.

## Data and server needs

- `PestProblemView` per field built from `pestPressure`, `sprayResistance`, active beneficials and the crop profile: pressure, threshold, stage window, degree days/share, wetness, resistance band, last mode, beneficial species and suppression, treatment economics.
- `PestProfileView` for the drawer and encyclopedia (host crop, stage window, 420 DD, wetness threshold, $22/acre, 80% efficacy, 20% max loss).
- `BeneficialOptionView` from `BENEFICIAL_PROFILES` with target ids, efficacy, cost/acre, persistence and crop compatibility (`beneficialTargetsCrop`, `beneficials.ts:319-326`).
- A `suppression` field beside `pressure` in the field pest view so the UI can show "pressure 48, suppressed by lady beetles 35%".
- `HarvestAttributionView` per lot with estimate versus settled columns and outlet prices.
- Protocol: extend `PestDeskView` and `FieldPestView` (`protocol.ts:986-998`, `1127-1135`) rather than adding a parallel endpoint; add `SprayPreviewView` sections so nested economics survive preview (`preview-details.ts`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/pests`, `GET /api/sessions/:id/beneficials/options`, `GET /api/sessions/:id/lots/:lotId/attribution`.
- Do not derive this in the client from Records: the walk skips `ledger`, `events` and `evidence` and caps fields at 14 (`records.ts:17-30`, `125`).

## Accessibility

- Keyboard path: field tile -> aphid chip -> drawer -> compare card -> release or spray -> confirm; focus is trapped in the drawer and returns to the chip.
- Gauge: `role="progressbar"` with `aria-valuetext` "Pressure 48 of 100, threshold 55, below threshold"; suppression meter and resistance segments each expose text.
- Beneficial icons are SVG with text labels and descriptions, never emoji-only; the tray is a list, not a grid of unlabeled pictures.
- Status is icon + word + colour; the compare is a real table with row and column headers so a screen reader hears cost, efficacy and risk per option.
- Reduced motion turns the pressure animation into a static delta; sound is opt-in and never carries meaning.
- Units are always labelled ($/acre, total $, bu, days, %); integer beneficial counts; tabular figures.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a field once and understands a pest can reduce yield; they can read a field card and a cost line.
- **Likely misconception:** "a spray always helps". The compare shows $22/acre, 80% efficacy and the beneficial-harm cost beside the free wait and the release options, so the trade-off is visible before the decision.
- **First success:** scout a soybean field, see lady beetles in the tray, and choose release or spray with the cost, suppression and resistance consequence shown.
- **Teaching order:** pressure bar and Scout, then the threshold, then spray versus beneficials, then resistance, and at harvest the attribution.
- **Safe practice:** a rejection is specific and keeps the form; a weather-washed spray is reported with its remaining options, not silently lost.

## Usability risks

- **Knocking out the beneficials that were holding the aphids** - prevention: "this spray also ends your active beneficial releases" appears before confirm; recovery: the tray explains what each species eats and the release remains one click away.
- **Spraying when suppression is already high** - prevention: the suggestion asks "Beneficials are holding - wait?" and the compare puts the wait card first; recovery: a guard setting can refuse a spray above a suppression share.
- **Trust risk: treating the degree-day band as money** - prevention: the band is dashed, tagged Advisory, and never rendered in dollars; recovery: the harvest attribution is the only place bushels and dollars appear, with the settled grade separated.
- **Repeating one mode until resistance rises** - prevention: the resistance meter reads "Same-mode sprays: 2 - resistance rising" before the next spray; recovery: the spray form flags a rotation-safe mode.
- **Confusing the pollinator warning with a block** - prevention: the note says "can harm pollinators" and names hives; recovery: the confirm still shows the yield consequence instead of silently booking.

## Emotional experience and pacing

- **Before:** curiosity with a little alarm - a canopy crawling with aphids and a few lady beetles working the same rows.
- **During:** careful weighing - allies in the same rows, a cheap rescue, a long-term cost; the compare stays visually calm at level 1.
- **After:** pride when beneficials held the line, or a clear-eyed lesson when a spray backfired.
- **Peak and ending:** the choice in the aphid drawer is the peak; the harvest attribution beside the settled grade is the ending. Remove the "spray was dumb" shame: neutral-warm copy and a next-season note.

## Juice and feedback moments

- **Beneficial release** (level 2): the suppression meter rises and the aphid pressure dips; reduced motion: static delta; sound: soft chime, opt-in.
- **Spray work order** (level 2): ledger line and journal sentence post once; reduced motion: instant; sound: sprayer hiss, opt-in.
- **Resistance meter** (level 1): segments advance with the same-mode count sentence; reduced motion: same; sound: none.
- **Tray hover/focus** (level 1): each species expands to "what it eats" and release cost; reduced motion: same; sound: none.
- **Harvest attribution** (level 3, milestone): the estimated bushel loss counts beside the settled grade and stops exactly on the engine value; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Do students trust a beneficial-first strategy before they have seen a spray fail?
- Is the lady beetle's role distinct enough from the lacewing without a field guide?
- What share of the aphid loss should beneficials alone be able to prevent, given the 0.4 suppression floor?
- Does the bloom pollinator note change the spray choice, or is it noise at the moment of decision?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can diagnose an aphid outbreak and choose spray versus beneficials without opening the raw payload.
- [ ] The threshold decision shows cost ($22/acre), efficacy (80%), max loss (20%) and the expected trade-off.
- [ ] Beneficials visibly suppress pressure and are visibly harmed by sprays.
- [ ] The degree-day band is labelled advisory and never shown as cash.
- [ ] Resistance rises after same-mode sprays and is visible before the next spray.
- [ ] Loss reaches lot grade/yield and every sale outlet.
- [ ] Each rejection is specific and recoverable.
- [ ] The AI cockpit explains the beneficial-versus-spray choice.

## Core dependencies (out of scope)

- Aphid pressure math, the 420-degree-day band (advisory-only today) and the threshold formula.
- Beneficial suppression values, the shared 0.4 suppression floor and how releases expire on spray.
- Resistance constants and the harvest/settlement path for insect pressure.
- The bee-hazard yield factor and whether a bloom spray's pollinator harm reaches the settled lot.
- Season scoring and the price simulation behind the final sale.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - No aphid chip, pressure bar or beneficial indicator on the farm map or selected-entity card; the aphid problem is invisible until the Inbox reports a scout. - still open
  - The field observation publishes `pestPressure` (name, pressure, action threshold, degree-day share, provisional label) and `sprayResistance` (`observe.ts:869-918`), but no `src/_astro` component consumes either; the field desk hint cap of two per group (`field-desk.tsx:216-227`) can spend the pest group on `profileId` and `profileName`. - still open
  - The scout returns `beneficialReleases` from `activeBeneficialReleaseView` with species, targets, days remaining and the same suppression settlement uses (`beneficials.ts:250-279`, `field-work.ts:993`), yet the UI never shows suppression beside the pressure it is suppressing. - still open
  - No beneficials tray: the four species with their "what it eats", availability and $/acre (lady beetle $18, lacewing $22, wasp $26, mite $20, `beneficials.ts:24-57`) are not visible anywhere in the dashboard. - still open
  - Beneficial release is not a guided chore, so the resistance-safe option is strictly harder to reach than spraying - the opposite of the intended lesson. - still open
  - No pre-commit beneficial-harm line or tank-mix resistance warning; the only warning is the generic action hint (`hints.ts:7-13`). - still open
  - The treatment compare shows only values that happen to be on records; $22/acre, 80% efficacy and 20% max loss are never placed beside the wait option unless the record carries them. - still open
  - The threshold notch is often missing because the scout stores pressure in the observation and the threshold inside `treatment`, which record projection drops (`records.ts:149-165`). - still open
  - The 420-degree-day band is never drawn as progress, and the advisory styling is a small caption rather than a distinct visual class. - still open
  - Harvest attribution has no counterfactual bushel estimate, no settled grade side by side, and no link from an aphid factor to the lot's sale price at each outlet. - still open
  - No aphid-specific empty state, no threshold alert subscription, no automation guard such as "never spray when beneficial suppression is above X%". - still open
  - The AI cockpit has no aphid feed, beneficial overlay or spray-decision trace; `RunDetail` shows tool names only. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
