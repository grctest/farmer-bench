# Potato late blight - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-06-potato-late-blight.md` against the current FarmBench dashboard.

## Verdict

Partially supported - potato fields can be scouted and sprayed and `get_disease_risk` reports pressure, but there is no single active-problem card, no provisional-risk secondary line, no window strip and no harvest attribution.

## What the prompt asks for

- Make late blight feel fast and dangerous, with a clear protectant window and a 50% maximum-loss stake.
- Keep the potato problem list unambiguous: one active problem card at a time, so late blight is never hidden behind a provisional disease.
- Explain why the same field is not double-charged or double-counted when several potato problems could apply.
- Respect label, PHI, buffer and calibration gates for a $42/acre spray.
- Let resistance build with repeated same-mode use.
- Make yield and grade loss real at harvest and sale; keep the 320 degree-day band advisory.
- Provide a single active-problem card with a quieter provisional line, a pressure gauge, a protectant window strip, treatment compare, resistance meter and harvest attribution.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Active-problem card for a potato field | no | no | no | Field tiles show crop/stage/acres only (`view-model.ts:72-88`); `selected-entity.tsx:13-42` has one summary line |
| Secondary provisional-risk line (PVY, blackleg) | no | no | no | Provisional profiles exist in the engine (`pests.ts`) but are never named in the UI |
| Scout potatoes | yes | yes | no | `Scout a field` chore (`action-catalog.ts:82-90`); `scout_field` in Manual |
| Spray ($42/acre) with PHI/buffer feedback | partial | yes | no | `Spray a field` chore (`action-catalog.ts:72-81`); gates only appear as refusal messages from the tool |
| Read pressure and treatment band | partial | yes | no | `get_disease_risk` returns `infectionPressure`, `leafWetnessHours` and a treat/watch/clear band as Inbox text |
| First-match resolution explanation | no | no | no | Resolved by the engine (`pestProfileForCrop`) but never explained in the UI |
| Protectant window strip | no | no | no | No window view; work-window data is only in refusals |
| Treatment compare (spray / rotate / wait) | no | no | no | Separate forms |
| Resistance meter | no | no | no | Scout `resistance` at best an Inbox primitive |
| 320 degree-day advisory | no | no | no | Engine advisory exists but is not rendered |
| Harvest attribution and sale | partial | partial | no | Summaries (`protocol.ts:681-688`); aggregated lots (`holdings-card.tsx`); generic sale |
| AI cockpit first-match trace | no | no | no | `AIScreen.tsx` is a job console; `RunDetail.tsx` replays state |

## Gaps

- No active-problem card and no explanation of first-match precedence; a student cannot tell whether PVY, blackleg or late blight is "the" problem or whether they are being double-charged.
- No protectant window strip; the green/amber/red state and PHI days are invisible until a spray is attempted.
- No treatment compare, resistance meter, advisory tag or harvest attribution.
- The 50% maximum loss is never shown as a stake; nothing distinguishes it from a guarantee.
- No pest encyclopedia entry and no empty state.

## Proposed UX

- **Single active-problem card** on the potato field card: one disease name, one pressure bar, one treatment history, and a quieter secondary line "Other potato risks: PVY (provisional), Blackleg (provisional) - information only". A tooltip explains "Late blight takes precedence this week."
- **Pressure gauge** with threshold notch, a rising-trend arrow and a hatched advisory degree-day ghost.
- **Protectant window strip**: green/amber/red with wetness hours and days to PHI, plus buffer and calibration badges.
- **Treatment compare**: Spray ($42/acre, 70%, resistance +), Rotate, Wait (risk of 50% loss).
- **Resistance meter** with mode history.
- **Harvest attribution**: "Late blight cut this lot by X bu - estimated" beside the settled grade.
- **Duplicate feedback**: "Already treated today - no double charge", with a link to the field's treatment history.
- Primary flow: wet-weather alert → active-problem card → window strip → compare → spray with all gates shown → response badge → harvest attribution → sale.

## Data and server needs

- `FieldPestView` with `activeProblem` (resolved profile), `provisionalProblems[]` (informational, no charge), pressure, threshold, stage, degree days, window state, PHI/buffer/calibration gates, resistance and treatment economics.
- A `ProblemResolutionView` explaining the first-match order in plain language.
- Protocol: `ActiveProblemView`, `SprayWindowView`, `ResistanceView`, `LossAttributionView`; structured preview sections rather than primitive-only `details` (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/problems`, `GET /api/sessions/:id/fields/:fieldId/spray-window`.
- Redactions: `redactSeeds` (`observation.ts:22-36`) and the Records skip list (`records.ts:15-29`) mean the problem history must be projected from field state.

## Accessibility

- Keyboard path through the problem card, gauge, window and confirm.
- Pressure uses shape + text + colour; the active-problem card has one clear heading and the provisional line is marked "provisional - research in progress" when read aloud.
- Units are $, acres, bu, hours and days; the wetness chart has a screen-reader summary and reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student sees one clear active potato problem and is never confused by double-counting.
- [ ] Late blight is never hidden behind a provisional disease.
- [ ] The preview shows $42/acre, window, PHI, buffer and resistance.
- [ ] A mistimed spray has an honest outcome.
- [ ] The 50% maximum loss is visible as a stake, not a guarantee.
- [ ] Loss reaches grade/yield and every outlet.
- [ ] The advisory band is never money.
- [ ] The AI cockpit explains the first-match resolution.

## Core dependencies (out of scope)

- First-match ordering between potato diseases, pressure math and wetness thresholds.
- The 320-degree-day band (advisory-only today), threshold formula and resistance constants.
- Settlement and harvest-grade wiring across outlets.
