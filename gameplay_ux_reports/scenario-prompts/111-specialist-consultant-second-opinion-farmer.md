# Specialist-consultant second-opinion farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/111-specialist-consultant-second-opinion-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a consult reply card already shows the specialist, fee, confidence, brief quality, staleness and a published second-opinion line, and the source catalog is honest about accuracy and bias, but there is no advisor bench, no booking composer with cap and fee, no compare card, no contract-review or union gate on the forms they block, and no advice ledger.

## What the prompt asks for

- Every specialist shows a fee, a reply lag and an accuracy cap, so advice is a purchase rather than a magic button.
- Book a real question about a field, herd or contract; the reply is bounded and confidence-scored and never peeks at hidden farm truth.
- Read the reply: recommendation, confidence band, what it was based on, and freshness.
- Resolve conflict: when two replies disagree, the reconciled suggestion is composed from what each expert said - the player cannot cherry-pick.
- Respect the gates: a specialty sale waits for a fresh contract review; a wage change waits for current union advice.
- Budget advice: per-specialist caps stop consultation from becoming free omniscience.
- Learn from the spend: a season ledger shows which advice changed a decision and which was noise.
- An Advisors desk, a Consultation inbox, a Compare card, a Contract review card at the grain sale wizard and a Union advice gate on payroll, plus suggestion cards and journal/inbox results.
- A booking preview naming the fee, the reply day, the cap left and the gate the reply would clear; the second-opinion button repeats its own fee and cap.
- An in-dialog receipt: fee posted, reply due date, inbox link; the later reply card carries recommendation, confidence band, basis and expiry, never a bare "done".
- Warnings for a stale reply, a reached cap, conflicting replies, a gate deadline and a review that expires before the sale.
- Never hide that a reply is stale, that a second opinion is a separate purchase, or that the resolution is composed rather than chosen.
- Accessibility: confidence as a word band plus a number, the exact question quoted on the reply, long replies collapsed, tabular fees and dates, gate cards keyboard-reachable from sale and payroll, reduced motion.
- Manual: a consultation group with schema forms and entity pickers. AI cockpit: the calls made, their fees and reply days, and rejected calls with codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialist bench with fee, lag, accuracy, cap | no | no | no | No advisor bench; `SPECIALISTS` with fee, lag, accuracy and bias exists only in the engine (`consultation.ts:35-89`) |
| Booking composer with topic, entity, brief | partial | partial | no | Generic tool form; `manage_consultation` is registered (`consultation.ts:41-80`); the entity desk has no composer |
| Booking preview: fee, reply day, cap left, gate | no | partial | no | `ConsultReplyCard` shows a fee only after the fact (`info-desk.tsx:316-330`); no cap or gate line before booking |
| Reply card: recommendation, confidence, basis, freshness | partial | no | no | `info-desk.tsx:256-368`: suggestion, confidence %, brief quality, stale day, conflict note; basis is not quoted |
| Second opinion as a separate purchase | partial | no | no | Published second-opinion line (`info-desk.tsx:331-352`, parsed `:239-248`); no request button, fee or cap |
| Composed resolution of two replies | no | no | no | Engine composes (`consultation.ts:895`, `:1208`) but no Compare card exists |
| Contract review gate at specialty sale | no | no | no | `SaleGateBanner` (`sale-gate-banner.tsx:35-97`) has no review block; sale wizard uses it at `grain-sale-wizard.tsx:157` |
| Union advice gate on payroll | no | no | no | Payroll board (`people-desk.tsx:995-1120`); `consult_union_rep` exists (`consultation.ts:340-357`) with no UI gate |
| Per-specialist cap visible | no | no | no | `MAX_CONSULTS_PER_SPECIALIST` (`consultation.ts:97-99`) is never projected to the UI |
| Advice ledger | no | no | no | No fee ledger by specialist or decision link |
| Source catalog: accuracy, bias, lag, cost | yes | partial | no | `info-desk.tsx:1689-1790`; `adviceSourceRows` (`sensor-plan.ts:260-286`) |
| Conflict disclosure | yes | no | no | "Conflict disclosed: this specialist sells what it recommends." (`info-desk.tsx:353-359`) |
| Stale reply warning | partial | no | no | Stale-on row (`info-desk.tsx:342-347`) and reply state badge (`:286-295`); no expiry-to-gate link |
| Empty state | partial | no | no | "No specialist consultations on the books. Book one from the quick actions below." (`info-desk.tsx:1802-1805`) |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic records, forms or a fragment; no = nothing in the dashboard.

## Gaps

- No consultation projection at all: `protocol.ts` has no consultation slice, so the UI only sees a reply when an alert happens to carry `specialistId` (`info-desk.tsx:174-236`).
- No bench: fees, lags, accuracy bands and remaining caps are engine constants (`consultation.ts:35-99`) that never reach the player before a purchase.
- No cap surface before or after booking; the tool refuses with a code the generic form shows afterwards.
- No compare card, no composed resolution, no third-opinion path; the player sees a second-opinion verdict but cannot act on it.
- No gates: the sale wizard and payroll card never ask the consultation state, so the two professional gates in the prompt do not exist in the UI.
- No advice ledger, so the spend cannot be reviewed against decisions.
- The reply card does not quote the question asked, so advice is decontextualized (`info-desk.tsx:256-368`).
- The basis line ("from your soil test and the last 3 passes") is absent; only brief quality is numeric.
- No suggestion card for a review expiring before a sale or a cap about to be reached.

## Proposed UX

- **Advisors desk** (People tab or the Information desk's Sources tab): one card per specialist - name, what they answer, fee, reply lag, accuracy band, cap used and `Book`. No portrait needed; identity is the name and the topic list.
- **Question composer**: topic select drawn from the specialist's real topics, entity picker (field, herd, contract), and a bounded brief with a live "brief quality" hint. A note says the reply is only as good as the brief.
- **Booking preview** before Confirm: fee, reply day, cap left, and the gate the reply would clear; `Second opinion` repeats its own fee and cap. Confirm opens the same action form prefilled.
- **Reply card** in the Consultation inbox: the quoted question, the recommendation, a confidence band as word plus number, the basis sentence, reply date and expiry chip, conflict note when present, and `Request second opinion` / `Act on this`.
- **Compare card**: two replies side by side with agreed points, disagreed points, and the engine's composed resolution with its own confidence. A `Book a third opinion` button carries its fee.
- **Gate cards**: a Contract review card inside the grain sale wizard and a Union advice gate on the payroll card, each naming the requirement, the review date, the expiry and one enabling action.
- **Budget control**: per-specialist cap with what remains, reachable from the bench.
- **Advice ledger**: fees this season by specialist, replies used, and the decisions they touched.
- **Empty state**: "No advice yet. The agronomist is the cheapest first question; the contract review is only needed when you sell on a specialty contract."
- **Progressive disclosure**: bench, then composer, then reply, then compare - no more than one open dialog.

## Data and server needs

- A `consultation` desk slice in `TurnContext`: specialists (label, topics, fee, lag, accuracy band, cap, used), replies (question, suggestion, confidence, basis, reply day, expiry, conflict, second-opinion state) and the composed resolution.
- Expose `manage_consultation` verbs (`request`, `status`, `resolve_second_opinion`, `rebook`) with their fees and caps from `consultation.ts:41-80`, `:895`, `:1208`.
- Project the contract-review verdict and union-advice verdict into the sale and payroll slices so the gates can be rendered and tested (`consultation.ts:110-160`).
- Publish the basis sentence and the quoted brief on each reply; publish the composed resolution's contributing points per specialist.
- Keep reputation discounts an engine multiplier and show it as a line only when the engine applies one (`consultation.ts:24-33`).
- Add an `unavailable` state when no second opinion exists for a specialist in this run, instead of a dead button.
- Record fees once in the ledger and expose the decision-link rows for the ledger panel.

## Accessibility

- Confidence is a word band plus a number, never colour alone.
- The exact question is quoted on the reply card so advice is never decontextualized.
- Long replies collapse to a summary with the full text one layer down.
- Fees and dates are tabular; gate cards are keyboard-reachable from the sale and payroll forms, with focus returned on close.
- Reduced motion removes the reply-arrival animation; content is unchanged.
- At 360 px the bench and compare card stack in one column with no horizontal overflow; Book and Compare are 44 px targets.
- Axe: the Advisors desk and booking dialog are clean, and each reply's accessible name includes its specialist and date.

## Player mental model and learnability

- **Prerequisites:** experts give probabilities, not commands, and the question shapes the answer.
- **Likely misconception:** that two opinions can be merged by keeping the one you prefer. The compare card must show the resolution is composed from both, and that the player chooses what to ask, not what to conclude.
- **First success:** booking one consultation and reading a confidence-scored reply that changes a real decision.
- **Teaching order:** ask, read, compare, clear a gate, budget the bench.
- **Safe practice:** practice mode; a contract review is previewed before the sale; the first fee is small enough to experiment with one question.

## Usability risks

- **A stale reply is treated as current** - prevention: a freshness chip with reply date and days to expiry; recovery: rebook from the same card.
- **The reply is read as ground truth** - prevention: the confidence band and the "based on your brief" line; recovery: a second opinion.
- **The sale block looks like a bug** - prevention: the gate names the required review and the enabling action; recovery: the review card opens from the banner.
- **The second opinion is assumed free** - prevention: fee and cap sit on the button; recovery: the ledger shows both charges.
- **A fee is assumed negotiable** - prevention: the fee is engine-set and read-only; recovery: none needed, the receipt is final.
- **Book is disabled with no visible reason at the cap** - prevention: "3 of 3 agronomist consults used - the vet still has 2"; recovery: the budget control sets a new cap or points to another specialist.
- **Two conflicting replies are merged by preference** - prevention: the compare card shows the composed resolution and which points each expert contributed; recovery: a third opinion is offered with its fee.

## Emotional experience and pacing

- **Before:** humility - a question you cannot answer alone.
- **During:** the careful pleasure of framing a good question and reading a nuanced answer.
- **After:** clarity, or a productive disagreement that makes the decision feel earned.
- **Peak and ending:** the peak is a second opinion that changes your mind before a costly mistake; the ending is the season advice ledger. Remove the feeling of buying certainty - advice is always an estimate.

## Juice and feedback moments

- **Reply arrives** (level 2): the inbox entry unfolds once into the recommendation with its confidence band; reduced motion: the card appears in full; sound: one soft paper turn, opt-in.
- **Second opinion resolves** (level 3): the two replies align and the resolution line settles with its confidence; reduced motion: static resolution; sound: a quiet two-note agreement, opt-in.
- **Gate clears** (level 2): the contract or payroll lock opens and the enabling action disappears; reduced motion: static unlock; sound: one clean click, opt-in.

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
- [ ] A second opinion is a separate purchase and is resolved from both replies, not the player's preference.
- [ ] The per-specialist cap is visible before booking and after it is reached.
- [ ] Consultation fees post once and appear in the advice ledger.
- [ ] When the engine offers no second opinion or discount, the card says so instead of showing a dead button.
- [ ] No tool name, JSON or specialist id on the desk; replies are quoted by question and date.
- [ ] Every number is bounded and unit-labelled: fee, cap, lag in days and confidence, with the budget defaulted.
- [ ] The booking ends in-dialog with the fee receipt, and the reply card marks confidence, basis and freshness.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names that a stale reply cannot clear its gate.

## Core dependencies (out of scope)

- Consultation fees, reply lags, accuracy caps and per-specialist limits are engine and catalog truth.
- Second-opinion resolution, confidence composition and the contract-review and union-advice gates are engine rules; the UI displays their results.
- Reputation discounts on professional fees are engine multipliers where they exist; the UI never invents one.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
