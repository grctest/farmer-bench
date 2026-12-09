# Mycotoxin and PHI downgrade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/15-mycotoxin-phi-downgrade-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine enforces pre-harvest intervals, tracks wet-holding and Fusarium/DON risk, and can reject lots, but the dashboard has no PHI clock, wet-bin risk card, compliance checklist, residue test result or rejection letter; the player only meets the rule as a validation error or a raw tool message.

## What the prompt asks for

- The pre-harvest interval as a visible clock on the field, the harvest dialog and the calendar.
- Wet holding taught as a mold risk with a time component.
- A visible path from a compromised lot to a real consequence: sample grade, residue failure, buyer rejection or price penalty.
- Prevention levers: wait to harvest, aerate or dry, divert to feed, test before selling.
- Traceability as a checklist that matters at the buyer gate, with missing documents named.
- A recovery route: retest, clean, appeal, insurance claim or another buyer.
- A Compliance card, PHI countdown chip, wet-bin risk card, rejection notices, a residue test request and a traces checklist.
- A downgrade always attributed ("Sample grade: mold damage from 6 days in a wet bin").

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| PHI clock before spray/harvest | no | partial | no | PHI is enforced by `engine/application-constraints.ts`; `get_spray_stop_status` (`tools/registry/observability.ts`) can return the window as Inbox text, but no component shows a countdown. |
| Wet-bin risk card | no | partial | no | `get_storage_status` returns moisture, wet-holding, mycotoxin index and spoilage as Inbox text (`tools/registry/observability.ts`); `wetHoldingHours` is not projected to a card. |
| Compliance checklist per lot | no | no | no | No component reads residue/traceability state. |
| Residue test request and result | no | partial | no | Lab tools exist as specialist forms (`food-safety-residue-lab.ts`); results land as Inbox text. |
| Traceability documents | no | partial | no | Document tools are generic forms; missing items are not named in a checklist. |
| Rejection notice with next steps | no | partial | no | Engine messages appear in tool envelopes (`explainCode` in `game/language.ts` covers a few codes). |
| Divert to feed | no | partial | no | Channel tools exist; no guided diversion action. |
| Downgrade attribution on the ticket | no | no | no | No ticket model; grade lines are not projected. |

## Gaps

- PHI is a rule the player discovers by being refused; there is no countdown on the field card, harvest dialog or calendar, and no warning when spraying would collide with the expected harvest.
- Wet-holding risk has no UI: the lot's hours and limit are not in `TurnContext`, so no mold-risk meter or two-action emergency card can appear.
- The compliance panel concept (PHI clear, moisture safe, traceability complete, residue test current) does not exist.
- Residue test results are text; pass/fail, measured value, limit, lab and date are not laid out as a card.
- Traceability gaps are generic "incomplete", not a named list with where to fix each.
- Rejection letters are engine strings with no structured next steps.
- Mycotoxin/Fusarium risk (`donRiskPct`, `fusariumRejected`) is stored on the lot but never shown, so a rejection feels arbitrary.

## Proposed UX

- **PHI chip** on the field card and in the harvest and spray dialogs: product, applied day, interval, earliest harvest day, countdown ("opens in 3 days") and a warning if the planned harvest is inside the interval, with `Wait` and `Harvest anyway (blocked)` explanations.
- **Wet-bin risk card** in Holdings: moisture, temperature, days held, a mold-risk meter with words and two actions `Dry/Aerate` and `Sell/Divert now`, each with cost.
- **Compliance panel** per lot: a checklist of PHI clear, moisture safe, traceability complete and residue test current, each with a status word and a fix link.
- **Residue test result card**: pass/fail, measured value, limit, lab, date, and a likely cause on failure.
- **Traceability checklist**: required documents with status and a place to file each; incomplete items named individually.
- **Rejection letter** view: buyer, lot, reason, allowed next steps (retest, clean, appeal, alternate buyer) and a date.
- **Divert to feed** action from a compromised lot card with a receipt.
- Empty state: "No compliance holds. Keep bins dry and respect spray intervals."

Primary flow: spray dialog shows PHI window → apply → field card counts down → harvest dialog warns or allows → wet bin raises a risk card → dry/divert/sell → test → result card → if rejected, a letter with next steps.

## Data and server needs

- Project PHI state per field: last application product, applied day, `phiDays`, `phiUntilDay`, status.
- Project wet-holding and mold risk per lot (`moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grainTemperatureC`, `donRiskPct`, `fusariumRejected`).
- Project residue test status and results, and traceability document status per lot.
- Add structured rejection data (`buyer`, `lotId`, `reason`, `allowedActions`, `day`) to the sale result rather than only a message.
- Extend `PreviewResult` for sales with the acceptance conditions and penalty if a test fails.
- Add a compliance alerts slice so warnings appear in the Deadline tab before the harvest.
- Keep PHI enforcement, residue outcome and traceability gating server-side.

## Accessibility

- The countdown is text ("opens in 3 days") and a date, not a colour-coded bar alone.
- Mold risk is a word plus a number plus a meter.
- Document checklists are keyboard navigable with status as text.
- Rejection letters are readable prose with headings and a next-action list.
- Reduced motion disables the meter pulse.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The PHI clock is visible before spraying and before harvesting.
- [ ] A wet-held lot shows a mold-risk estimate and two concrete next actions.
- [ ] A residue failure or grade downgrade changes the buyer's response and the settlement visibly.
- [ ] Traceability gaps are named individually with a fix for each.
- [ ] The same seed produces the same mold risk, test results and buyer responses.

## Core dependencies (out of scope)

- The mold and mycotoxin risk model, and whether it changes grade or payment.
- PHI enforcement at harvest and the residue-test outcome model.
- Whether traceability completeness gates buyer acceptance or is advisory.
- Grade discount tables and buyer acceptance rules.
