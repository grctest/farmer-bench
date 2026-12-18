# Specialist-consultant second-opinion farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/111-specialist-consultant-second-opinion-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Information desk already renders a paid-consultation reply card with fee, confidence, brief quality, reply timing, a stale-on day, a disclosed conflict of interest, a published second-opinion verdict and an "Act on this" button (`src/_astro/src/components/game/info-desk.tsx:257-368`), and the language layer turns engine codes such as `SECOND_OPINION_REQUIRED`, `ADVICE_EXPIRED` and `CONTRACT_REVIEW_REQUIRED` into plain sentences (`src/_astro/src/game/language.ts:153-154`, `:177-178`, `:505-506`). What is absent is everything a player needs *before* buying advice: no advisor bench with fee, lag, accuracy band and remaining cap, no question composer, no cap display, no compare card that composes two replies, no contract-review or union-advice gate on the forms they block, and no advice ledger. The conceptual owner "union advice" no longer appears anywhere in the current frontend, so that gate cannot be shown at all.

## What the prompt asks for

- Every specialist shows a fee, a reply lag and an accuracy cap, so advice is a purchase rather than a magic button.
- Book a real question about a field, herd or contract; the reply is bounded, confidence-scored and never a peek at hidden farm truth.
- Read the reply: recommendation, confidence band, what it was based on, and how fresh it is.
- Resolve conflict: when two replies disagree, the reconciled suggestion is composed from what each expert said, not cherry-picked.
- Respect the gates: a specialty sale waits for a fresh contract review; a wage change waits for current union advice.
- Budget advice: per-specialist caps stop consultation from becoming free omniscience.
- Learn from the spend: a season ledger shows which advice changed a decision and which was noise.
- An Advisors desk, Consultation inbox, Compare card, Contract review card at the grain sale wizard and Union advice gate on payroll, with suggestion cards and journal/inbox results.
- A booking preview naming fee, reply day, cap left and the gate cleared; the second opinion repeats its own fee and cap.
- An in-dialog receipt: fee posted, reply due date and inbox link; the reply card carries confidence, basis and expiry, never a bare "done".
- Warnings for a stale reply, a reached cap, conflicting replies, a gate deadline and a review expiring before sale; nothing hidden about staleness or the second purchase.
- Confidence as a word band plus a number, the exact question quoted, long replies collapsed, tabular fees/dates, 360 px stacking, 44 px targets and an axe-clean desk.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic records, forms, alert parsing or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialist bench: fee, lag, accuracy, cap | no | no | no | No bench; accuracy/bias/lag live only in the published advice-source rows (`src/_astro/src/game/sensor-plan.ts:260-286`) and are not specialist cards |
| Booking composer: topic, entity, brief | partial | partial | no | Generic specialist actions exist (`src/_astro/src/game/action-catalog.ts:756`, `:2694-2717`) but are filtered out of the Guided dock (`src/_astro/src/islands/GameScreen.tsx:312-316`) |
| Booking preview: fee, reply day, cap, gate | no | partial | no | The action dialog previews calls, not a consultation deal (`src/_astro/src/components/game/action-dialog.tsx:506-555`) |
| Reply card fields (confidence, fee, timing) | partial | no | no | `ConsultReplyCard` shows fee "charged at request", confidence %, brief quality, reply timing (`src/_astro/src/components/game/info-desk.tsx:257-339`) |
| Basis / quoted question on the reply | no | no | no | "Reply kind: advice or procedure: not published"; no question text is stored (`src/_astro/src/components/game/info-desk.tsx:321-322`) |
| Confidence as word band plus number | partial | no | no | Numeric percentage only, with no verbal band (`src/_astro/src/components/game/info-desk.tsx:311-316`) |
| Stale reply visible | yes | no | no | "Stale on day N" row and `reply expired` badge (`src/_astro/src/components/game/info-desk.tsx:288-297`, `:333-338`) |
| Conflict of interest disclosed | yes | no | no | "Conflict disclosed: this specialist sells what it recommends." (`src/_astro/src/components/game/info-desk.tsx:340-347`) |
| Second opinion shown as separate purchase | partial | no | no | Second-opinion cleared/confidence plus raw source ids (`src/_astro/src/components/game/info-desk.tsx:323-332`); no fee or cap on a request button |
| Composed resolution of two replies | partial | no | no | Engine verdict is displayed, composition is not explained (`src/_astro/src/components/game/info-desk.tsx:223-232`) |
| Contract-review gate at sale | partial | no | no | Sale gate has a generic `contract` block (`src/_astro/src/game/herd-plan.ts:807-823`) but no freshness review; code copy exists (`src/_astro/src/game/language.ts:505-506`) |
| Union advice gate on payroll | no | no | no | The token "union" is absent from the current frontend; payroll card has no advice gate (`src/_astro/src/components/game/people-desk.tsx`) |
| Per-specialist cap visible | no | no | no | No cap field is parsed or rendered; only a generic "no advisor terms published" line (`src/_astro/src/components/game/info-desk.tsx:1689-1690`) |
| Advice ledger | no | no | no | Journal/inbox list replies but no fee-by-specialist ledger or decision links |
| Empty state | partial | no | no | "No specialist consultations on the books. Book one from the quick actions below." (`src/_astro/src/components/game/info-desk.tsx:1801-1805`) |
| Source catalog honesty | yes | partial | no | `adviceSourceRows` publishes accuracy/bias/conflict per source (`src/_astro/src/game/sensor-plan.ts:260-286`) |

## Gaps

- `consultReplies` parses only alerts that happen to carry a `specialistId` (`src/_astro/src/components/game/info-desk.tsx:175-178`); there is no consultation projection in `TurnContext` (`src/_elysia/app/src/protocol.ts:4723-4787`), so pending bookings, caps and ledgers cannot be built.
- No advisor bench: fee, lag, accuracy and remaining cap never appear before purchase; the only catalogue view is "No advisor terms published." (`src/_astro/src/components/game/info-desk.tsx:1689-1690`).
- The reply card exposes `secondOpinion.sourceIds.join(', ')` verbatim (`src/_astro/src/components/game/info-desk.tsx:328-331`) - raw ids on a player surface - and does not explain how the two replies were combined.
- "Reply kind: advice or procedure: not published" (`src/_astro/src/components/game/info-desk.tsx:321-322`) means the player cannot tell what the advice actually is.
- The exact question and basis sentence are not projected, so advice is decontextualized; the prompt explicitly requires quoting the question.
- Confidence is a bare percentage, not a word band plus number (`src/_astro/src/components/game/info-desk.tsx:311-316`); it is easy to read as certainty.
- The "Act on this" button resolves an enabling tool and prefills action fields (`src/_astro/src/components/game/info-desk.tsx:237-255`, `:356-365`) but there is no cap or fee next to a second-opinion request.
- The sale gate block union has `contract` but no `contract-review-freshness` or `union-advice` id (`src/_astro/src/game/herd-plan.ts:807-823`), and `SaleGateBanner` offers no review card; the union concept is entirely absent from the frontend.
- `GameScreen` deliberately removes the specialist verb from the Guided action dock (`src/_astro/src/islands/GameScreen.tsx:312-316`), so a student must use the tool browser to consult.
- No advice ledger ties fees to decisions, so "which advice paid" cannot be learned.

## Proposed UX

- Reuse the **Farm Office** shell and `DomainDesk` layout (`src/_astro/src/components/game/domain-desk.tsx:11-20`) for an **Advisors desk** tab beside the Information desk: one card per specialist with name, topics it answers, fee, reply lag in days, accuracy band as words plus a number, and cap used/remaining with `Book`. No portraits; identity is the name and topic list.
- **Question composer**: a `ChoreWizard`-style three-step dialog (topic, entity picker from fields/herds/contracts, bounded brief) with a live "brief quality" hint and a note that the answer is only as good as the brief. Reuse `schema-form.tsx` controls and `entity-options.ts` pickers; no typed ids.
- **Booking preview** in the shared `action-dialog.tsx` step→preview→receipt flow (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-555`): fee, reply day, cap left and the gate the reply would clear, all above Confirm. A second-opinion button repeats its own fee and cap instead of looking free.
- **Consultation inbox** built on the existing `ConsultReplyCard`, upgraded to quote the exact question, show the recommendation, a confidence word band plus percentage, the basis sentence, reply date and an expiry chip. Long text collapses to a summary with the full text one layer down.
- **Compare card**: two replies side by side with agreed and disagreed points, then the engine's composed resolution with its own confidence and a plain statement that the player chose what to ask, not what to conclude. A `Book a third opinion` button carries its fee.
- **Gate cards**: add a Contract-review card to the grain sale wizard and a Union-advice gate to the payroll card, each naming the requirement, the review date, expiry and one enabling action; reuse `SaleGateBanner` (`src/_astro/src/components/game/sale-gate-banner.tsx:48-141`) once the gate ids exist. A stale review renders as blocked with "Next step: rebook".
- **Budget control** on the bench and an **Advice ledger** in Records/More Tools: fees by specialist, replies used, decisions touched, with a "not published" cell for anything the engine omits.
- **Suggestions** integration: "Your contract review expires in 3 days" and "Agronomist cap reached - the vet still has 2" surface through the existing suggestions panel; journal/inbox receive a receipt line on each booking and reply.
- No new desks beyond the Advisors desk the prompt requires; everything else reuses Information, sale wizard, payroll, Records and the action dialog.

## Data and server needs

- Add a bounded `consultation` slice to `TurnContext` (`src/_elysia/app/src/protocol.ts:4723-4787`): specialists (label, topics, fee, reply lag, accuracy band, cap, used), pending bookings (question, entity, due day), replies (quoted question, recommendation, confidence, basis, reply day, expiry, conflict, second-opinion state) and the composed resolution with contributing points.
- Publish a `contractReview` verdict into the sales slice and a `unionAdvice` verdict into the payroll/labour slice; today the client only sees generic code strings in `language.ts:153-154`, `:177-178`, `:505-506`.
- Expose per-specialist caps and a fee ledger from the engine; the UI must never infer a cap from a rejection code.
- Publish the composed resolution's contribution rows, and an explicit `unavailable` state when no second opinion exists for a specialist in this run.
- Redaction: specialist ids and source ids are internal; publish human labels and quote the player's own question. Reputation fee discounts stay engine multipliers and appear only when applied.
- Manual/AI surfaces should publish the same calls with fees, reply days and rejection codes so the cockpit can show consultation spend without exposing hidden farm truth.

## Accessibility

- Confidence is a word band plus a number, never colour alone; the conflict and stale chips carry icon plus text.
- Quote the exact question on the reply card so advice is never decontextualized; long replies collapse with the full text one layer down.
- Fees, caps, reply days and confidence use tabular figures with units ($/day/%); gate cards are keyboard-reachable from the sale and payroll forms, with focus trapped and restored on dialog close (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- Reduced motion removes the reply-arrival animation; the content is unchanged. `prefers-reduced-motion` is seeded at `src/_astro/src/styles/global.css:216-217`.
- At 360 px the bench, reply card and compare card stack in one column with no horizontal overflow; Book, Compare and Act are 44 px targets.
- Axe: the Advisors desk and booking dialog are clean, and each reply's accessible name includes its specialist and date; names match visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows experts give probabilities, not commands, and that a question shapes the answer.
- **Likely misconception:** that two opinions can be merged by keeping the one you prefer. The compare card must show the resolution is composed from both replies, and that the player chooses what to ask, not what to conclude.
- **First success:** booking one consultation and reading a confidence-scored reply that changes a real decision.
- **Teaching order:** ask → read → compare → clear a gate → budget the bench. Specialist actions should be surfaced in the Guided dock, not hidden in the tool browser.
- **Safe practice:** practice mode; a contract review is previewed before the sale; the first fee is small enough to experiment with one question.

## Usability risks

- **A stale reply is treated as current** - prevention: freshness chip with reply date and days to expiry; recovery: rebook from the same card (`src/_astro/src/components/game/info-desk.tsx:333-338`).
- **The reply is read as ground truth** - prevention: confidence word band plus the "based on your brief" line; recovery: a clearly-priced second opinion (`src/_astro/src/components/game/info-desk.tsx:311-316`).
- **The sale block looks like a bug** - prevention: the gate names the required fresh review; recovery: open the review card from the banner (`src/_astro/src/game/language.ts:505-506`).
- **Trust risk - the second opinion looks free or the composed verdict looks like a player choice** - prevention: fee and cap on the button and contribution rows on the compare card; recovery: the ledger shows both charges (`src/_astro/src/components/game/info-desk.tsx:323-332`).
- **Book is disabled with no visible reason at the cap** - prevention: "3 of 3 agronomist consults used - the vet still has 2" on the control itself; recovery: the budget control sets a cap or points to another specialist.
- **A fee is assumed negotiable** - prevention: engine-set and read-only in the UI; recovery: the receipt is final.

## Emotional experience and pacing

- **Before:** humility - a question the player cannot answer alone.
- **During:** the careful pleasure of framing a good question and reading a nuanced answer.
- **After:** clarity, or a productive disagreement that makes the decision feel earned.
- **Peak and ending:** the peak is a second opinion that changes the player's mind before a costly mistake; the ending is the season advice ledger. Remove the feeling of buying certainty - advice is always an estimate.

## Juice and feedback moments

- **Reply arrives** (level 2): the inbox entry unfolds once into the recommendation with its confidence band; reduced motion: the card appears complete; sound: one soft paper turn, opt-in.
- **Second opinion resolves** (level 3): two replies align and the resolution line settles with its confidence; reduced motion: static resolution; sound: a quiet two-note agreement, opt-in.
- **Gate clears** (level 2): the contract or payroll lock opens and the enabling action disappears; reduced motion: static unlock; sound: one clean click, opt-in.
- All decisions and forms stay at level 1; nothing decorative plays over the booking preview.

## Open questions

- How much specialist text is enough to feel real without becoming a reading tax?
- Should confidence be numeric, verbal, or both for a student audience, and at what threshold does a band change word?
- How do we teach "advice is not a command" without making the specialists feel useless?
- Is a union-advice gate still part of the current engine, or should the payroll gate be retired rather than designed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reply shows its confidence word band, basis and freshness date.
- [ ] The exact question is quoted on the reply card; no raw source or specialist id is shown.
- [ ] A stale reply visibly fails to clear its gate and offers a rebook action.
- [ ] A second opinion is a separate purchase and is resolved from both replies, not the player's preference.
- [ ] The per-specialist cap is visible before booking and after it is reached.
- [ ] Consultation fees post once and appear in the advice ledger.
- [ ] When the engine offers no second opinion or discount, the card says so instead of showing a dead button.
- [ ] No raw tool name, JSON or id appears on the desk; every number is bounded and unit-labelled with the budget defaulted.
- [ ] The deal - fee, reply day, cap left and gate cleared - is visible before commitment; booking ends in-dialog with a receipt.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names that a stale reply cannot clear its gate.

## Core dependencies (out of scope)

- Consultation fees, reply lags, accuracy caps and per-specialist limits are engine and catalog truth; the UI never invents them.
- Second-opinion resolution, confidence composition and contract-review and union-advice gates are engine rules; the UI displays their results.
- Reputation discounts on professional fees are engine multipliers where they exist.
- The current frontend has no union-advice concept at all; if the engine no longer exposes it, that gate cannot be represented without a core change.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
