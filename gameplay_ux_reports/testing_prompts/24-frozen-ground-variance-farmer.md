# Frozen-ground variance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/24-frozen-ground-variance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine refuses to let a caller string authorise a winter spread, cuts efficacy for frozen ground, setbacks and late incorporation, and keeps gross nutrients beside the applied factor on the record, and the manure wizard exists with an estimate preview, but there is no variance card, no applied-versus-credited columns, no frozen-ground banner beyond a field-record warning and no violation record view.

## What the prompt asks for

- A winter spread is authorised by a state-stamped variance, never by a caller string.
- An application near a protected boundary is reduced or blocked, with the distance shown.
- A delayed incorporation cuts efficacy at settlement, not just in a warning.
- The spread may post, but efficacy drops and exactly one violation is recorded.
- Credited N/P/K matches the reduced efficacy, never the raw spread amount.
- Applied and credited nutrients sit side by side with the reason for the difference.
- A field card with frozen/thawed status, slope, setback lines, last application date and its credited nutrients.
- A variance card showing the recorded state - active, expired, none - beside the caller's note marked unverified.
- An incorporation timeline: applied at, deadline, incorporated at, and the efficacy that follows.
- A nutrient preview with two columns, applied and credited, the efficacy percentage between them and a reason line.
- A violation record card with date, field, rule broken and penalty, shown once even if the spread is retried.
- A frozen-ground banner with the frost icon, ground temperature and what a winter spread requires.
- An empty state: "No applications this season. Choose a field and a manure source to see a preview."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Only a recorded variance counts | no | partial | partial | `emergencyDnrVariance` from input is echoed as ignored (`manure.ts:480-483`); `manureVarianceActive` reads persisted state (`manure-application.ts:178-193`); no variance card exists |
| Setbacks bite with distance shown | partial | partial | partial | The engine checks calibrated setbacks and cuts efficacy on breach or unknown distance (`manure.ts:565-595`); the wizard warns from local 30/90 m constants (`manure-plan.ts:187-203`) |
| Incorporation matters at settlement | partial | partial | partial | `manureIncorporationTiming` cuts efficacy to 0.7 when late (`manure-application.ts:705-750`); the wizard silently pre-fills `incorporated_within_1_to_4_days` (`manure-spread-wizard.tsx:104-110`) |
| Breach costly but survivable, recorded | partial | partial | partial | Frozen, window, runoff and incorporation breaches each call `recordViolation` (`manure.ts:500-620`; `compliance.ts:1066-1100`); no violation record is observed or shown |
| No free nutrient | partial | partial | partial | Soil nutrients are scaled by efficacy (`manure.ts:177-208`, `666-680`); the wizard's `nutrientPreview` shows raw storage-derived totals only (`manure-plan.ts:160-179`) |
| Applied versus credited legible | no | no | no | The tool returns gross and applied blocks with `efficacyFactor` (`manure.ts:757-800`); no component renders them |
| Field card with frost, setbacks, credit | partial | partial | partial | The field record feeds `spreadWindow` and `setbackChecks` (`manure-plan.ts:192-220`); the field card itself has no credit history |
| Variance card | no | partial | partial | `manureVariances` is engine state (`manure-storage.ts:55-85`); the variance appears only as an input key in the tool form |
| Incorporation timeline | no | no | no | No component shows applied-at, deadline or incorporated-at |
| Two-column nutrient preview | partial | partial | no | The wizard shows a single estimate list (`manure-spread-wizard.tsx:128-140`; `manure-plan.ts:160-179`) |
| Violation record card | no | no | no | Compliance violations (`compliance.ts:1086-1099`) are not in any observation or desk |
| Frozen-ground banner | partial | partial | partial | `spreadWindow` emits a warning only when the field record carries `ground_frozen` or snow (`manure-plan.ts:213-220`); no banner shows temperature or the winter requirement |
| Empty state | no | no | no | The wizard has no empty-state copy for a season with no applications |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The manure wizard (`manure-spread-wizard.tsx`) never exposes a variance control, and the caller's `emergencyDnrVariance` is deliberately ignored by the engine (`manure.ts:480-483`); a player cannot see whether a variance is active.
- `nutrientPreview` (`manure-plan.ts:160-179`) derives N/P2O5/K2O from storage-record fields and labels every row "(estimate)"; it never shows the efficacy factor or the credited total the engine settles.
- The wizard hard-codes `applicationMethod: 'incorporated_within_1_to_4_days'` (`manure-spread-wizard.tsx:107-110`), which selects the 22.5% volatilization band (`manure-application.ts:286-290`) without telling the player.
- `setbackChecks` uses local 30 m and 90 m constants (`manure-plan.ts:187-190`) rather than the engine's water-class rule (`manureSetbackMetres`, `manure-application.ts:602-630`), so the warning can disagree with the settlement.
- No violation record is visible: `recordViolation` writes to `extendedSystems.compliance.violations` (`compliance.ts:1086-1099`), which no projection publishes.
- The frozen-ground warning only fires if the field record happens to carry `ground_frozen`; the actual winter assessment is computed from weather and soil temperature in the tool (`manure.ts:497-520`).
- `language.ts:3-31` has no entries for `winter_rule:*`, `frozen_ground:*` or `incorporation_late:*` warning strings, so the result details stay machine-shaped.
- The glossary has "setback" (`glossary.ts:398-404`) but no "variance" or "incorporation" entry.

## Proposed UX

- **Field card (Fields desk):** a frost chip "Frozen - 2 °C" or "Thawed", slope, the setback lines as a small diagram with measured distances, and "Last application: day 132 - credited 84 lb N, 22 lb P2O5".
- **Frozen-ground banner (application screen):** a frost icon, the ground temperature and one sentence, "A winter spread needs a recorded DNR variance. Your typed note is not a variance." with a "How to get one" link.
- **Variance card:** two rows - "Recorded: none this year" or "Recorded: emergency DNR variance, issued day 310" - and beneath it "Your note: 'emergency' - unverified, ignored by the field". A disabled attest control when no variance is on file.
- **Nutrient preview:** two aligned columns, "Applied 420 lb N / 160 lb P2O5 / 340 lb K2O" and "Credited 210 lb N / 80 lb P2O5 / 170 lb K2O", with the efficacy "50%" sitting between them and a reason line, "Frozen ground - runoff efficacy 0.5".
- **Incorporation timeline:** "Applied day 132, 9:00 · Deadline day 136 · Incorporated: not yet" with the efficacy the delay implies.
- **Violation record card:** one chip per recorded breach with the date, field, rule ("manure on frozen ground") and the penalty, plus "Recorded once - retrying the spread cannot duplicate it".
- **Application receipt:** after the spread, the gross and applied values, the efficacy factor, the storage drawn and the warnings as sentences.
- **Primary flow:** field -> frost banner -> variance state -> rate and incorporation -> two-column preview -> confirm -> credit settles -> violation chip if breached.
- **Empty state:** "No applications this season. Choose a field and a manure source to see a preview."

## Data and server needs

- Publish `manureVariances` (kind, issued year) from `extendedSystems` into an observation or desk view; the record shape exists (`manure-storage.ts:55-85`).
- Publish compliance violations or a bounded "breaches this season" list from `extendedSystems.compliance.violations` (`compliance.ts:1086-1099`).
- Surface the tool's `applicationRules.nutrientEffects.gross/applied/efficacyFactor` and `winterRuleAssessment` (`manure.ts:757-800`) in a structured `PreviewResult.details` (`protocol.ts:1219`).
- Add `groundTemperatureC`, `snowCoverCm` and thaw state to the field observation so the banner is not dependent on an arbitrary `ground_frozen` record field.
- Return the ignored caller args (`groundFrozen`, `snowCoverCm`, `emergencyDnrVariance`) from the application result; the engine already builds that list (`manure.ts:455-483`).

## Accessibility

- Keyboard path: field picker -> variance card -> rate fields -> incorporation control -> preview; focus returns to the field card after a refusal.
- Frozen status and violations are icon plus text plus colour, never a blue or red tint alone.
- Numbers carry units - tonnes, kg N/P/K, hours, metres - in tabular figures with applied and credited aligned.
- Reduced motion: the credit settles to its final number; no spreading animation is required.
- Plain language: "variance" as "a recorded exception", "setback" as "a buffer distance" and "incorporation" as "working the manure into the soil" (`glossary.ts` has only setback today).

## Player mental model and learnability

- **Prerequisites:** manure carries nutrients, frozen ground changes the risk, and water bodies are protected.
- **Likely misconception:** that a typed note authorises anything, or that the tonnes spread are the nutrients received; the variance card and the two nutrient columns correct both.
- **First success:** seeing the credited number come in below the applied number and reading exactly why.
- **Teaching order:** summer spread -> frozen ground -> variance -> setback -> incorporation -> violation record.
- **Safe practice:** practice mode on a field with a generous setback; a breach is costly but never destroys the save.

## Usability risks

- **Applied is mistaken for credited** - prevention: two columns with the efficacy percentage between them; recovery: the field card keeps both numbers.
- **A self-attested variance is assumed accepted** - prevention: the recorded state sits beside the note, with "unverified" on the caller text; recovery: the card says how to obtain a real variance.
- **A violation is duplicated or missing** - prevention: one record card keyed by date and rule; recovery: the journal lists every record.
- **Trust risk: full credit despite a breach** - prevention: the credit always reflects efficacy; recovery: the violation record explains the cut.

## Emotional experience and pacing

- **Before:** confidence - the field needs the manure and the note is written.
- **During:** tension as the frost banner, the setback line and the incorporation clock all appear.
- **After:** consequence - the credit is lower and the reason is specific.
- **Peak and ending:** the peak is the credited number dropping below the applied number; the ending is a compliant spread or a knowingly priced breach. Remove the feeling that compliance is arbitrary.

## Juice and feedback moments

- **Frozen-ground banner appears** (level 1): a frost icon with the ground temperature and the winter-spread requirement; reduced motion: static banner; sound: none.
- **Nutrient credit settles** (level 2): the applied line stays while the credited line settles under it with the efficacy percentage; reduced motion: final numbers; sound: none.
- **Violation posts** (level 2): a record chip settles with the date, field and rule; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: a breach still credits full nutrients** (level 3): a static "Finding: credit did not follow efficacy" banner holds the field row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should a breach ever be blocked outright, or is "committable but costly" always the better lesson?
- Is the variance a player action - applying and waiting - or only a state event that happens to the farm?
- How much nutrient arithmetic can a student read before the preview becomes a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Only a recorded variance from state authorises a winter spread, never a caller string.
- [ ] The setback check reduces or blocks an application near a protected boundary.
- [ ] Delayed incorporation cuts efficacy at settlement.
- [ ] A breach posts at most once as a recorded violation and the credit drops.
- [ ] Credited N/P/K matches the reduced efficacy, not the raw spread amount.

## Core dependencies (out of scope)

- The winter-spread assessment and the variance-active check are engine authority (`manure-application.ts:178-283`).
- The setback and incorporation gates are engine calculations that decide the credit (`manure-application.ts:559-750`).
- Nutrient crediting from an accepted application is engine behaviour (`manure.ts:666-680`).
- State invariants that keep a breached application valid and recorded are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The manure wizard (`manure-spread-wizard.tsx`) never exposes a variance control, and the caller's `emergencyDnrVariance` is deliberately ignored by the engine (`manure.ts:480-483`); a player cannot see whether a variance is active.
  - `nutrientPreview` (`manure-plan.ts:160-179`) derives N/P2O5/K2O from storage-record fields and labels every row "(estimate)"; it never shows the efficacy factor or the credited total the engine settles.
  - The wizard hard-codes `applicationMethod: 'incorporated_within_1_to_4_days'` (`manure-spread-wizard.tsx:107-110`), which selects the 22.5% volatilization band (`manure-application.ts:286-290`) without telling the player.
  - `setbackChecks` uses local 30 m and 90 m constants (`manure-plan.ts:187-190`) rather than the engine's water-class rule (`manureSetbackMetres`, `manure-application.ts:602-630`), so the warning can disagree with the settlement.
  - No violation record is visible: `recordViolation` writes to `extendedSystems.compliance.violations` (`compliance.ts:1086-1099`), which no projection publishes.
  - The frozen-ground warning only fires if the field record happens to carry `ground_frozen`; the actual winter assessment is computed from weather and soil temperature in the tool (`manure.ts:497-520`).
  - `language.ts:3-31` has no entries for `winter_rule:*`, `frozen_ground:*` or `incorporation_late:*` warning strings, so the result details stay machine-shaped.
  - The glossary has "setback" (`glossary.ts:398-404`) but no "variance" or "incorporation" entry.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
