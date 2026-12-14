# Specialist-consultant second opinion - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/111-specialist-consultant-second-opinion-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - consultation tools exist and the Info desk renders advice reads with a value, an error band, an expiry and a conflict-of-interest warning, but there is no advisor bench, question composer, reply or compare card, no contract-review or union gate, and no advice ledger; every consultation verb is specialist-only.

## What the prompt asks for

- A bench where every specialist shows a fee, reply lag and accuracy cap, so advice reads as a purchase.
- A question composer tied to a real field, herd or contract, with a bounded, confidence-scored reply - never a peek at hidden truth.
- A reply card: recommendation, confidence band, basis, reply date and an expiry chip.
- Conflict resolution: when two replies disagree, a composed resolution built from both - the player cannot cherry-pick.
- Professional gates: a specialty sale waits for a fresh contract review; a wage change waits for current union advice.
- Per-specialist caps so consultation cannot become free omniscience.
- A season ledger showing which advice changed a decision and which was noise.
- Guided surfaces: Advisors desk, Consultation inbox, Compare card, Contract review card in the grain sale wizard, Union advice gate on the payroll card; suggestion cards; journal and inbox results.
- Manual: consultation tool group with schema-driven forms and entity pickers.
- AI cockpit: consultation calls, fees, reply days and rejected calls with codes.
- Warnings: stale reply, reached cap, conflicting replies, gate deadline, review expiring before the sale.
- Never hide that a reply is stale, that a second opinion is a separate purchase, or that the resolution is composed rather than chosen.
- Accessibility: confidence as word plus number, the question quoted on the reply, long replies collapsible, tabular fees and dates, keyboard-reachable gates, reduced motion, 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advisor bench with fee, lag, accuracy, cap | no | no | no | No component; specialists exist only as tool inputs (`consultation.ts:39-120`) |
| Book a consultation from a card | partial | yes | no | `manage_consultation` request (`consultation.ts:150-186`) is an unmapped specialist row in `action-catalog.ts:1250-1264` |
| Read a reply with confidence, basis, freshness | partial | partial | partial | Advice reads `info-desk.tsx:645-689`: source, topic, `estimate`, `value ± errorBand`, expiry, conflict warning |
| Compare two replies and composed resolution | partial | yes | no | `resolve_second_opinion` (`consultation.ts:279-323`) is a specialist form; no compare card |
| Contract review gate at the sale | no | no | no | `grain-sale-wizard.tsx:1-173` has no review card or gate |
| Union advice gate on payroll | no | no | no | `people-desk.tsx:583-643` payroll board has no gate; `consult_union_rep` (`consultation.ts:324-395`) is unmapped |
| Per-specialist cap visible before and after booking | no | partial | no | Cap is an engine rule; no UI reads it |
| Advice ledger: fees, replies used, decisions touched | no | no | no | No component or plan module |
| Suggestion card for expiring review | no | no | no | `suggestions.ts:97-341` has no consultation branch |
| Reply quoted with the question asked | partial | partial | no | `info-desk.tsx:658-674` shows source and topic, not the brief |
| Journal/inbox result for fee and reply | partial | partial | partial | Inbox entries (`protocol.ts:1179-1189`); no consultation-specific line |
| Stale reply fails its gate and offers rebook | no | no | no | No gate exists to fail |
| Second opinion shown as a separate purchase | partial | partial | no | `consultation.ts:279` requires a second id; no fee shown in the UI |
| Honest unavailable state (no second opinion / no discount) | no | no | no | No card to say it |
| Rejected call with code and next action | yes | yes | partial | `outcome-banner.tsx`, `language.ts:3-38` |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- No Advisors surface: the only consultation presence is the chip count (`info-desk.tsx:28-34,286-296`) and the advice-reads list (`info-desk.tsx:645-689`).
- No reply card: advice reads show source, topic, value, band and expiry, but not the question, the recommendation sentence, the basis ("from your soil test and the last 3 passes") or a rebook verb.
- No compare card: `resolve_second_opinion` (`consultation.ts:279-323`) exists but the disagreement is never displayed side by side, and the composed resolution is invisible.
- No gates: `grain-sale-wizard.tsx` sells without a contract review, and `people-desk.tsx:583-643` shows payroll without a union-advice requirement.
- No cap display: nothing shows `3 of 3 agronomist consultations used`.
- No advice ledger: fees and decisions are not summarised anywhere; the Finance desk has receipts but no specialist attribution.
- `manage_consultation`, `consult_union_rep` and `request_consultation` are specialist rows (`action-catalog.ts:1250-1264`), so Guided Farm has no verbs.
- The reply's confidence band is a raw `±` number (`info-desk.tsx:671-674`) without a word band (`low`, `medium`, `high`).
- `glossary.ts` has no confidence, second opinion or consultation terms.
- No suggestion card when a review is about to expire (`suggestions.ts`).

## Proposed UX

- **Advisors desk** (Info tab or its own Office tab): a bench of cards - agronomist, vet, nutritionist, contract lawyer, union rep - each with `Fee $50 · Reply 1 day · Confidence cap medium · 1 of 3 this season`, and a `Book` verb.
- **Question composer**: topic select, entity picker (field, herd, contract), a short brief textarea, and a note `The reply is only as good as what you tell it.`
- **Booking preview**: fee, reply day, remaining cap, and `Clears: contract review (if fresh)` when a gate is attached.
- **Reply card** in the Consultation inbox: the quoted question, one-sentence recommendation, `Medium confidence (0.62)` with a word band, `Based on: your soil test, last 3 scouting passes`, reply date, and an expiry chip `Fresh 12 more days`.
- **Compare card**: two replies side by side with `Agree on` / `Disagree on` lists, then `Composed resolution: <engine text> (confidence 0.58)` and `Book a third opinion ($40, 1 of 3 left)`.
- **Gate cards**: in the grain sale wizard, `This contract needs a fresh review before sale` with review date, `Book review` and `Proceed anyway` (if the engine allows); the same card on the payroll board for a wage change.
- **Advice ledger**: fees by specialist, replies used, decisions touched, and `What it changed` lines.
- **Empty state**: `No advice yet. The agronomist is the cheapest first question; the contract review is only needed when you sell on a specialty contract.`
- Primary flow: Advisors -> agronomist card -> composer (field, question) -> preview -> confirm -> inbox placeholder -> reply card on its day -> act or second opinion -> compare -> gate clears.

## Data and server needs

- A typed `ConsultationDeskView` in `protocol.ts`: `specialists[] {id, name, specialty, feeCents, lagDays, accuracyCap, capUsed, capLimit}`, `requests[] {id, specialistId, topic, subjectId, brief, bookedDay, replyDay, status}`, `replies[] {id, requestId, recommendation, confidence, confidenceBand, basis, replyDay, expiresDay, stale}`, `gates[] {id, kind, entityId, reason, reviewId, expiresDay, enablingTool}`, `ledger[] {specialistId, feeCents, day, decisionRef?}`.
- Map `manage_consultation` (`consultation.ts:39`), `consult_union_rep` (`:324`) and `request_consultation` (`:396`) into `action-catalog.ts` with specialist/entity pickers and previews.
- `PreviewResult.details`: fee, reply day, remaining cap, gate that will clear.
- Second-opinion resolution must come from the engine (`consultation.ts:279`) so the UI can never let the player pick the preferred answer.
- Keep any hidden farm truth out of the reply payload; the engine already returns advisory text.

## Accessibility

- Confidence is a word band plus a number, never color alone.
- The exact question is quoted on the reply card so advice is never decontextualized.
- Long replies collapse to a summary with the full text one layer down.
- Fees and dates use `tabular-nums`; gate cards are keyboard-reachable from the sale and payroll forms, with focus trapped in dialogs (`action-dialog.tsx:64`).
- Reduced motion removes the reply-arrival unfold; the content is unchanged.
- 8th-grade copy; confidence, second opinion and gate added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** experts give probabilities, not commands, and a question shapes an answer.
- **Likely misconception:** that two opinions can be merged by keeping the one you prefer. The compare card must show that the resolution is composed from both replies and that the player chooses what to ask, not what to conclude.
- **First success:** booking one consultation and reading a confidence-scored reply that changes a real decision.
- **Teaching order:** ask -> read -> compare -> clear a gate -> budget the bench.
- **Safe practice:** practice mode; a contract review is previewed before the sale; one question is cheap enough to experiment.

## Usability risks

- **A stale reply is treated as current** - prevention: a freshness chip with the reply date and days to expiry; recovery: rebook from the same card.
- **The reply is read as ground truth** - prevention: the confidence band and the `based on your brief` line; recovery: a second opinion.
- **The sale block looks like a bug** - prevention: the gate names the required review and the enabling action; recovery: open the review card from the banner.
- **The second opinion is assumed free** - prevention: the fee and cap are on the compare button; recovery: the ledger shows both charges.
- **Trust risk: a fee is assumed negotiable** - prevention: the fee is engine-set and read-only; recovery: the receipt is final and repeats the amount.

## Emotional experience and pacing

- **Before:** humility - a question you cannot answer alone.
- **During:** the careful pleasure of framing a good question and reading a nuanced answer.
- **After:** clarity, or a productive disagreement that makes the decision feel earned.
- **Peak and ending:** the peak is a second opinion that changes your mind before a costly mistake (level 3); the ending is the season advice ledger. Remove the feeling of buying certainty: advice is always an estimate.

## Juice and feedback moments

- **Reply arrives** (level 2): the inbox entry unfolds once into the recommendation with its confidence band; reduced motion: the card appears in full; sound: one soft paper turn, opt-in.
- **Second opinion resolves** (level 3): the two replies align and the resolution line settles with its confidence; reduced motion: static resolution; sound: a quiet two-note agreement, opt-in.
- **Gate clears** (level 2): the contract or payroll lock opens and the gate action disappears; reduced motion: static unlock; sound: one clean click, opt-in.

## Open questions

- How much specialist text is enough to feel real without becoming a reading tax?
- Should confidence be numeric, verbal, or both for a student audience?
- How do we teach "advice is not a command" without making the specialists feel useless?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reply shows its confidence, basis and freshness date.
- [ ] A stale reply visibly fails to clear its gate and offers a rebook action.
- [ ] A second opinion is shown as a separate purchase and resolved from both replies, not the player's preference.
- [ ] The per-specialist cap is visible before booking and after it is reached.
- [ ] Consultation fees post once and appear in the advice ledger.
- [ ] When the engine does not offer a second opinion or a discount, the card says so instead of showing a dead button.

## Core dependencies (out of scope)

- Consultation fees, reply lags, accuracy caps and per-specialist limits are engine and catalog truth.
- Second-opinion resolution, confidence composition and contract-review and union-advice gates are engine rules; the UI displays their results.
- Reputation discounts on professional fees are engine multipliers where they exist; the UI never invents one.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - No Advisors surface: the only consultation presence is the chip count (`info-desk.tsx:28-34,286-296`) and the advice-reads list (`info-desk.tsx:645-689`).
  - No reply card: advice reads show source, topic, value, band and expiry, but not the question, the recommendation sentence, the basis ("from your soil test and the last 3 passes") or a rebook verb. - likely addressed - verify
  - No compare card: `resolve_second_opinion` (`consultation.ts:279-323`) exists but the disagreement is never displayed side by side, and the composed resolution is invisible.
  - No gates: `grain-sale-wizard.tsx` sells without a contract review, and `people-desk.tsx:583-643` shows payroll without a union-advice requirement.
  - No cap display: nothing shows `3 of 3 agronomist consultations used`.
  - No advice ledger: fees and decisions are not summarised anywhere; the Finance desk has receipts but no specialist attribution.
  - `manage_consultation`, `consult_union_rep` and `request_consultation` are specialist rows (`action-catalog.ts:1250-1264`), so Guided Farm has no verbs.
  - The reply's confidence band is a raw `±` number (`info-desk.tsx:671-674`) without a word band (`low`, `medium`, `high`).
  - `glossary.ts` has no confidence, second opinion or consultation terms.
  - No suggestion card when a review is about to expire (`suggestions.ts`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
