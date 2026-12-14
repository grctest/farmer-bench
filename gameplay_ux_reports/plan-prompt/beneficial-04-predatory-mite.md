# Predatory mite release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-04-predatory-mite.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine retarget is done: `predatory_mite.targetPestIds` is `['gray_leaf_spot']` (`src/farmbench/engine/beneficials.ts:49-56`), the source row now reads "gray leaf spot releases on corn" (`src/farmbench/catalog/source-register.ts:1506`), and `tests/unit/biofixes-beneficials.test.ts:174-186` asserts the new target and that corn rootworm gets no suppression. What remains is entirely the UI disease surface: no disease-pressure card under the pest list, no mite-vs-fungicide comparison (the generic Spray/Release/Wait strip is the closest thing), no release countdown card, and no release history table with observed outcomes.

## What the prompt asks for

- Present the mite as gray leaf spot control (a disease, not an insect), 2,000¢/acre, 28 days, provisional 0.25 efficacy (the lowest band).
- Teach pest control versus disease-pressure management without calling the mite a fungicide.
- Make the low efficacy honest: show the band, the suppression floor and a recommendation to scout more often.
- Keep the 28-day window, the six-release cap, the duplicate rule and expiry visible.
- Compare with a fungicide on cost, duration, residue and expected effect.
- Link the release to disease-severity readings and to harvest quality.
- Guided Farm: a "Leaf spots in Field 4" card under disease pressure (not in the pest list), a planner, a countdown card and an expiry reminder.
- Manual: Shop field supplies, a field Health tab with severity and release history, More Tools entries for scouting and release.
- AI cockpit: the model's disease scouting, chosen beneficial, cost and follow-up severity reading.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mite metadata: gray leaf spot target, 2,000¢/ac, 28 d, 0.25 band | partial | partial | partial | Planner row prints `25% efficacy · 2,000¢/ac · 28 d` (`pest-desk.tsx:730-744`); tool result carries cost, acres and suppression (`field-work.ts:1774-1792`); catalogue is projected (`observe.ts:329-340`) |
| Band labelled provisional, with provenance and floor | no | no | no | Band renders as a bare percent (`pest-desk.tsx:734-737`); register row is never read by the UI (`source-register.ts:1497-1508`); floor `MIN_SUPPRESSION = 0.4` is engine-only (`beneficials.ts:66,380-382`) |
| Gray leaf spot visible per field | partial | no | partial | Profile chip among insects (`pest-desk.tsx:591-629`, readout chips `pest-desk.tsx:1482-1493`); scout JSON has `disease` (`field-work.ts:958-987`) |
| Disease card separate from the insect pest list | no | no | no | Profiles are one flat list; the record-driven "Pest groups" disease bucket (`pest-desk.tsx:1069-1109`) is empty without disease records |
| Disease severity, spread trend, affected area | partial | partial | no | Threshold meter from one merged pressure (`pest-desk.tsx:1521`, meter `pest-desk.tsx:1643-1705`; `pest-plan.ts:144-189`); no trend or area anywhere |
| "Living control (disease)" label | no | no | no | Only "Beneficial insect"/predator copy exists (`glossary.ts:230-237`; `action-catalog.ts:773-783`) |
| Mite vs fungicide comparison: cost, duration, residue, best-when | partial | no | no | Compare tab shows Release predatory mites vs Spray vs Wait with ¢/ac, efficacy, persistence note (`pest-desk.tsx:1368-1651`, compare `pest-desk.tsx:1559-1585`; `pest-plan.ts:1201-1265`); no fungicide name, residue or band |
| Release dialog: acres, total, cap meter, expiry, band caveat | partial | partial | no | Action form prefills the field (`pest-desk.tsx:82-97`); cost total only after the call (`field-work.ts:1774-1782`); cap badges (`pest-desk.tsx:642-647`, `742-748`) |
| Active release card: species, target, days left, band, scout action | partial | partial | no | Record card shows id, terminal `expires day`, 7-day warning (`pest-desk.tsx:651-712`); `daysRemaining`/`suppression` exist (`beneficials.ts:261-278`; `observe-alerts.ts:3455`) but are not rendered (`field-desk.tsx:284,409-410` is greenhouse-only) |
| History table with expired rows and observed severity change | no | no | no | Only a live record list; expired releases are dropped on the next release (`beneficials.ts:204`); no before/after severity is stored |
| Cap, duplicate, cash errors specific and non-destructive | partial | partial | partial | `DUPLICATE_RELEASE` and a generic `RECORD_CAP_EXCEEDED` are mapped (`language.ts:46,51`); `INCOMPATIBLE_BENEFICIAL`/`NO_ACTIVE_CROP` fall back to raw words (`language.ts:116-118`); error data is `{fieldId, beneficialId}` only (`field-work.ts:1795`) |
| Scouting reminder before expiry | partial | no | no | Only a static "Expiring within 7 days" paragraph (`pest-desk.tsx:701-712`); no scheduled reminder |
| Harvest-quality link / journal tie | partial | partial | no | Release appears in the journal call log (`GameScreen.tsx:482-503`); attribution matches pest/disease kinds but not `beneficial` (`harvest-attribution.ts:8-9,173-216`; `crop-desk.tsx:639-646`) |
| Guided first use framed as lower-efficacy | partial | no | no | Tutorial step says "while a pest is present" (`tutorial.ts:104-108`); no band caveat |
| Shop supply entry for the mite | - | partial | - | Generic product row by category (`shop-dialog.tsx:53-79,225-231`); 2,000¢ "each" unit (`bee_supply.json:111-123`) |

Legend: yes = a dedicated working surface; partial = a generic, read-only or JSON surface covers part of it; no = nothing in the dashboard presents it. Line numbers were read on 2026-12-13 while `pest-desk.tsx`, `pest-plan.ts`, `language.ts` and `tutorial.ts` were being edited by another process; section and function names are the durable anchor.

## Gaps

- The release record cannot name its target: `BeneficialRelease` persists only `beneficialId` and dates (`beneficials.ts:182-188`), so `targetList` falls back to links (`pest-plan.ts:433-451`) and the card reads `Targets: predatory_mite` (`pest-desk.tsx:674-685`).
- `coveredTargets` is built from those same target strings (`pest-plan.ts:727-747`), so the `· released` chip can never light up for `gray_leaf_spot` (`pest-desk.tsx:747-762`).
- No countdown: `daysRemaining` is computed (`beneficials.ts:271`) and shipped in the field observation (`observe-alerts.ts:3455`; `observe.ts:1186-1194`) but the dashboard reads `beneficialReleases` only in the greenhouse card (`field-desk.tsx:284,330-332,409-410`).
- No release history with outcomes: the "Beneficial releases" card is a live record list (`pest-desk.tsx:651-690`); expired rows vanish when the next release rewrites the field array (`beneficials.ts:204`), and no observed severity is attached to a release.
- Cap is shown farm-wide while the engine cap is per field: the badge counts every release card (`pest-desk.tsx:635-647`) against `MAX_BENEFICIAL_RELEASES_PER_FIELD` (`beneficials.ts:63,152-158`).
- The comparison never says "fungicide": the spray card is labelled `Spray` (`pest-plan.ts:1210-1231`), has no residue/PHI summary beyond the Review tab's generic plant-back text (`pest-desk.tsx:1589-1642`), and no "best when" line.
- The default comparison is hardcoded to wasp vs lacewing (`pest-plan.ts:763-769`), so mites never get the side-by-side note even when they are the disease option.
- Triage's Beneficial column stays empty for a gray leaf spot problem because it matches release targets, which are organism ids, against pest ids (`pest-triage-wizard.tsx:161-174`).
- The low band is not explained anywhere: 25% is shown without the source line, the floor, or the arithmetic that 75% of the pressure effect remains at this band (`beneficials.ts:380-382`; floor 0.4 does not bind at 0.25).
- No warning that a broad-spectrum insecticide spray silently removes active releases (`crop-operations.ts:1099-1119`); a player can lose a 28-day release without any message.
- The mite's 2,000¢/acre release price and the 2,000¢ "each" shop lot (`bee_supply.json:111-123`) use different units with no explanation.
- No `Severity held steady` versus `Severity improved` copy exists; a flat outcome is indistinguishable from a win.

## Proposed UX

- **Disease pressure card (Guided Farm, above the pest records, visually distinct from the insect list):** `Gray leaf spot - moderate - spreading on Field 4`, a severity bar with the word, affected area when reported, and a `What can I do?` button. Header copy: `Disease pressure - not an insect`.
- **Treatment comparison (from the card):** two columns, `Predatory mites - living control (disease)` and `Fungicide (chlorothalonil-type)`, each with `¢/acre`, `days`, `band (provisional 0.25 for mites, 0.65 for the fungicide)`, `residue/PHI`, and a `Best when` line: "early, low severity, organic goal" versus "high severity, fast spread".
- **Mite card copy:** `Targets: gray leaf spot (a disease, not an insect)`, `2,000¢/ac`, `28 days`, `provisional band 0.25 - the lowest band; some disease pressure can remain at full effect`, source line `beneficial-predatory-mite-release-band`.
- **Release dialog:** field picker with severity per field, acres, `2,000¢/ac x 24 ac = 48,000¢`, cap meter `2 of 6 active on this field`, `Active until day 206 (28 days)`, and `Scout before day 200 to judge the effect`.
- **Active release card:** `Predatory mites - gray leaf spot - 12 of 28 days - band 0.25 - active`, with `Scout to check` and the expiry date; keep the existing 7-day warning but tie it to the release id.
- **Follow-up result:** `Severity improved (0.31 -> 0.18)` or `Severity held steady (0.31 -> 0.30)` as distinct labels, never rounded up to a win.
- **History table:** real headers `Released | Field | Target | Cost | Expired | Observed severity | Status`, expired rows retained, and a `Release again` action per row.
- **Empty state:** "No mites active. They target disease, last 28 days, and work best with regular scouting."
- **Tutorial/glossary copy:** change "while a pest is present" to "while disease pressure is present" and the glossary entry from "Beneficial insect ... pest guild" to "a living control for a named pest or disease".
- **Error copy:** `INCOMPATIBLE_BENEFICIAL` -> "Predatory mites only work on crops where gray leaf spot is published (corn today).", `NO_ACTIVE_CROP` -> "Plant a crop first.", and the cash error with the shortfall amount.

## Data and server needs

- Persist scouting guilds separately instead of one maximum: `field-work.ts:919-928` stores `Math.max(weeds, insects, disease)` with `focus: 'pest'|'weed'` although the result publishes all three (`field-work.ts:958-987`; `info-records.ts:53-67`).
- Stop collapsing pressure into a single profile: `pestPressure` is built from one accumulated max fed to all three guilds (`observe-alerts.ts:3526-3560`; `pests.ts:249-275`), so gray leaf spot may not be the profile shown after a disease scout.
- Render the existing `beneficialReleases` projection (`observe.ts:1186-1194`; `observe-alerts.ts:3452-3455`) in the pest desk with `daysRemaining` and `suppression` (`beneficials.ts:250-279`).
- Add target ids, cost, acres and observed severity before/after to the release record or to a dedicated `beneficials` desk view (`protocol.ts:1009,1051-1066`), not just to the ledger memo (`beneficials.ts:189-201`).
- Add disease severity and trend to `FieldPestView`/`PestDeskView` (`protocol.ts:1122-1128,1288-1306`; `observation.ts:924-969`).
- Return the refusal reason from `release_beneficials` (`targetPestIds`, crop, field) instead of `{fieldId, beneficialId}` (`field-work.ts:1795`), and map `INCOMPATIBLE_BENEFICIAL`/`NO_ACTIVE_CROP` in `language.ts:3-110`.
- Surface `provenanceId` (`field-work.ts:1782`) and the floor (`beneficials.ts:66`) so the band can be labelled provisional with a source.
- Attach the release id to the harvest-attribution factors so the journal can link release to outcome (`harvest-attribution.ts:8-9,173-216`).

## Accessibility

- Disease and pest panels are separated by headings and words, not colour; the current target chips already pair colour with ` · released` text (`pest-desk.tsx:747-762`).
- The band reads `provisional 0.25` with a source line and one sentence on what the floor means, not a bare `25%`.
- The severity bar keeps the existing `role="progressbar"` with `aria-valuetext` (`pest-desk.tsx:1674-1688`) and adds the before/after values as text.
- Tables use real `<th scope="col">` headers and tabular numbers with units (`¢/ac`, `days`, `¢`).
- Severity-over-time charts need a data-table alternative; none exists yet.
- Reduced motion is handled globally (`global.css:216`); the confirm badge and severity update must degrade to instant text changes.

## Player mental model and learnability

- **Prerequisites:** the student knows leaf spots signal a disease and that fungicides are one response.
- **Likely misconception:** beneficials are insects that eat pests - reinforced today by the glossary (`glossary.ts:230-237`), the tutorial hint (`tutorial.ts:104-108`) and the mite's name in a mixed pest list (`pest-desk.tsx:591-629`).
- **First success:** see a gray leaf spot severity reading, compare mites with a fungicide, release on that field, and watch the follow-up reading say steady or improved.
- **Teaching order:** disease versus pest, the lower provisional band, the 2,000¢ per-acre total, the 28-day window, then extra scouting.
- **Safe practice:** the first release is guided and explicitly framed as lower-efficacy, with the organic certification journey linked.

## Usability risks

- **Expecting mites to eat aphids** - prevention: offer the release from the disease card and label it `Living control (disease)`; recovery: the comparison names the target.
- **Rounding a flat result up to a win** - prevention: `Severity held steady` and `Severity improved` are distinct; recovery: the history row keeps both numbers.
- **Disappointment at low efficacy** - prevention: band and floor with provenance; recovery: a scouting reminder before expiry.
- **Trusting the cap badge** - prevention: show the per-field count; recovery: list each field's releases with expiry dates.

## Emotional experience and pacing

- **Before:** concern - spots are spreading and the leaf sample looks worse.
- **During:** careful, patient management with modest expectations; the release is a commitment, not a kill.
- **After:** honest calm - stabilized is a result, not a failure.
- **Peak and ending:** the follow-up severity reading is the peak; the harvest-quality line is the ending. Remove hype - never sell the mite as a fungicide.

## Juice and feedback moments

- **Release confirm** (level 2): the active badge appears with the 28-day expiry date; reduced motion: instant badge; sound: none.
- **Severity follow-up** (level 2): the severity bar updates with an explicit steady/improved label; reduced motion: instant bar; sound: none.
- **Mite vs fungicide comparison** (level 1): cost, duration, band and residue line up side by side; reduced motion: same table; sound: none.

## Open questions

- Will students accept a lower-efficacy living control, or always pick the fungicide when both are offered on the same card?
- Does the disease-versus-pest distinction land from the card copy alone, without a tutorial sentence?
- Is 28 days right for a disease that moves slowly, and should the follow-up reading be forced at day 14 instead of left to the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell that predatory mites target gray leaf spot, a disease, and not insects.
- [ ] The band is shown as provisional and lower than the chemical alternative, with provenance.
- [ ] Total cost and the 28-day expiry are visible before confirmation.
- [ ] Active releases and expired history are both inspectable, with days remaining.
- [ ] Cap, duplicate and cash errors are specific and non-destructive.
- [ ] The follow-up result distinguishes stable from improved.
- [ ] The release is linked to the harvest outcome in the journal.

## Core dependencies (out of scope)

- Disease-pressure modelling, suppression settlement and harvest settlement are core-owned (`agronomy.ts:1687-1692`; `beneficials.ts:335-357`); the UI presents the provisional band and the observed severity.
- Per-guild scouting persistence (`field-work.ts:919-928`) and the single-profile `pestPressure` projection (`observe-alerts.ts:3526-3560`) are server work, not a frontend patch.
- Cash-only purchasing is a catalogue limitation; the lot unit mismatch (`bee_supply.json:111-123`) needs a catalogue decision, and a lot picker appears only when real beneficial lots exist.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
  - shop species cards
- **Still open** (this report's own Gaps):
  - The release record cannot name its target: `BeneficialRelease` persists only `beneficialId` and dates (`beneficials.ts:182-188`), so `targetList` falls back to links (`pest-plan.ts:433-451`) and the card reads `Targets: predatory_mite` (`pest-desk.tsx:674-685`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - `coveredTargets` is built from those same target strings (`pest-plan.ts:727-747`), so the `· released` chip can never light up for `gray_leaf_spot` (`pest-desk.tsx:747-762`). - still open
  - No countdown: `daysRemaining` is computed (`beneficials.ts:271`) and shipped in the field observation (`observe-alerts.ts:3455`; `observe.ts:1186-1194`) but the dashboard reads `beneficialReleases` only in the greenhouse card (`field-desk.tsx:284,330-332,409-410`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - No release history with outcomes: the "Beneficial releases" card is a live record list (`pest-desk.tsx:651-690`); expired rows vanish when the next release rewrites the field array (`beneficials.ts:204`), and no observed severity is attached to a release. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - Cap is shown farm-wide while the engine cap is per field: the badge counts every release card (`pest-desk.tsx:635-647`) against `MAX_BENEFICIAL_RELEASES_PER_FIELD` (`beneficials.ts:63,152-158`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - The comparison never says "fungicide": the spray card is labelled `Spray` (`pest-plan.ts:1210-1231`), has no residue/PHI summary beyond the Review tab's generic plant-back text (`pest-desk.tsx:1589-1642`), and no "best when" line. - still open
  - The default comparison is hardcoded to wasp vs lacewing (`pest-plan.ts:763-769`), so mites never get the side-by-side note even when they are the disease option. - still open
  - Triage's Beneficial column stays empty for a gray leaf spot problem because it matches release targets, which are organism ids, against pest ids (`pest-triage-wizard.tsx:161-174`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - The low band is not explained anywhere: 25% is shown without the source line, the floor, or the arithmetic that 75% of the pressure effect remains at this band (`beneficials.ts:380-382`; floor 0.4 does not bind at 0.25). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - No warning that a broad-spectrum insecticide spray silently removes active releases (`crop-operations.ts:1099-1119`); a player can lose a 28-day release without any message. - still open
  - The mite's 2,000¢/acre release price and the 2,000¢ "each" shop lot (`bee_supply.json:111-123`) use different units with no explanation. - _likely addressed - verify_ (wave: "shop species cards")
  - No `Severity held steady` versus `Severity improved` copy exists; a flat outcome is indistinguishable from a win. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
