# Extension bulletin - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-26-extension-bulletin.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard already publishes the raw material for the extension bulletin: a Source catalog with accuracy, bias, cash cost and lag (`src/_astro/src/components/game/info-desk.tsx:1690-1788`), an Advice inbox whose consult replies name an arrival day and a `secondOpinion` (`info-desk.tsx:175-235`, `:268-278`), and an evidence drawer that explicitly withholds the field truth and marks the tip an "estimate" (`:1860-1939`, `:1931-1935`). The `AdviceSourceRow` also carries `ownerHours` and `sellsRecommendation` (`src/_astro/src/game/sensor-plan.ts:244-285`), so a no-conflict, low-bias, free-but-slow source can be shown honestly. What is absent is the player-facing bulletin: no "answer in three days" deal on the ask, no lag timeline that compares answer day with a decision deadline, no structured brief separating evidence from recommendation, and no planning reminder.

## What the prompt asks for

- Teach that slow, reliable information is a planning tool: a three-day lag changes when you ask.
- Show honesty — no conflict of interest, low bias, solid accuracy.
- Make the owner-hour cost visible beside the zero cash cost.
- Encourage reading before the season, not during the crisis.
- Let the student compare with the fast paid service and the noisy neighbour.
- Guided Farm: Advisors tray, Sunday bulletin card, "read up before you plant" suggestion and a Today-card nudge.
- Manual: Advisors panel, bulletin reader, compare tray, request-advice palette entry.
- AI cockpit: an Extension Bulletin job card with lag, accuracy band and a planning decision.
- A topic and field/enterprise picker; an ask button stating cost, wait and decision date.
- A lag timeline with request day, answer day and deadline, warning when the answer is too late.
- Accessibility: heading outline, text alternative for the timeline, consistent cost/lag/accuracy order, 360 px stacking, 44 px targets, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| An Advisors-style ask surface | partial | partial | no | Info desk has "Advice inbox" and "Sources & plans" tabs (`info-desk.tsx:1223-1229`, `:1793-1819`) |
| Topic / field picker | partial | partial | no | `get_advice` has an `adviceTopic` option set; `source` is free text (`action-fields.ts:277-280`, `:776-782`) |
| Zero cash cost shown | partial | partial | no | Catalog prints `costCents === 0 ? 'free'` (`info-desk.tsx:1767-1773`) |
| Owner-hour cost shown | no | no | no | `ownerHours` parsed but not rendered (`sensor-plan.ts:250,271`; `info-desk.tsx:1690-1788`) |
| Three-day lag shown before asking | partial | partial | no | Catalog shows `lagDays` as "N d"; no ask-time deal (`info-desk.tsx:1774-1778`) |
| Accuracy / low bias / no conflict | partial | partial | no | Accuracy, bias words and "sells what it recommends" badge exist; no explicit no-conflict badge (`info-desk.tsx:1747-1788`) |
| Answer-day countdown on pending card | yes | yes | partial | Consult reply timing "reply in N days (day X)" (`info-desk.tsx:268-278`); pending due day (`:371-388`) |
| Lag timeline against a decision deadline | no | no | no | No deadline concept exists on the advice surface; only reply day is published |
| Structured brief: evidence vs recommendation | no | no | no | Advice read is value ± errorBand with a "Withheld" note, not a brief (`info-desk.tsx:1860-1939`) |
| "What would change this" section | no | no | no | Confidence label and errorBand are shown, but no sensitivity/revision text |
| Compare tray across sources | partial | partial | no | `secondOpinion.sourceIds` on consult replies (`info-desk.tsx:175-235`); no side-by-side card |
| Stale / expired / duplicate handling | yes | yes | no | `STALE_ADVICE`, `ADVICE_EXPIRED`, `DUPLICATE_ADVICE_REQUEST` have human copy (`language.ts:52,177-178,554-555`) |
| Planning reminder / early-ask hint | partial | partial | no | "Today at the farm" static hints exist (`suggestions-panel.tsx:52-66`) but no lag-aware reminder |
| AI job card with planning decision | no | no | no | Generic job list, log and timeline (`AIScreen.tsx:62-90`, `:243-297`) |

## Gaps

- **The three-day lag is a number, not a plan.** The catalog shows "N d" (`info-desk.tsx:1774-1778`) and the reply day appears on a pending card (`:268-278`), but nothing places the answer beside a decision deadline.
- **No deal before commitment.** The ask action says "Ask a paid advisor for a signal" (`action-catalog.ts:848-854`) and the source is a free-text id (`action-fields.ts:776-782`); there is no "free in cash · 0.25 owner-hours · answer in three days" card.
- **The owner-hour cost is dropped.** `AdviceSourceRow.ownerHours` is read (`sensor-plan.ts:250,271`) but not displayed (`info-desk.tsx:1690-1788`).
- **No structured brief.** Advice reads are value ± errorBand with an "estimate" tag and a withheld-truth paragraph (`info-desk.tsx:1860-1939`); evidence and recommendation are not separate labelled blocks, and there is no "not sure about" section.
- **No compare tray.** A second opinion is only a list of `sourceIds` (`info-desk.tsx:175-235`).
- **No planning reminder.** The suggestions panel shows static hints (`suggestions-panel.tsx:13-24`) with no lag arithmetic.
- **No request receipt.** The generic receipt (`action-dialog.tsx:1043-1082`) does not name the question, hours, answer day or deadline it must beat.

## Proposed UX

- **Advisor card.** "Extension bulletin: free, careful, slow." Show a no-conflict badge, low-bias words, solid accuracy, a 0.25 owner-hour line and a three-day lag chip — all from the published source row (`sensor-plan.ts:244-285`).
- **Ask dialog with lag timeline.** Topic and field/enterprise are pickers by name. Before Confirm, one card restates "Free in cash · 0.25 owner-hours · answer in three days", the computed answer day and, when a decision date is known, a three-node timeline: request day → answer day → decision deadline. If the answer lands after the deadline, the timeline marks it amber and the dialog suggests "ask earlier or use a faster source". Disabled Ask carries "No owner-hours left today — queue for tomorrow".
- **Bulletin reader.** A semantic article: title, summary, Recommendation and Evidence as separate labelled `<section>`s, a "Not sure about" list, and a footer date plus age. Every agronomic figure keeps its unit. The read is marked "estimate" until the journal records an outcome.
- **Compare tray.** The same question answered by bulletin, neighbour and paid source, sorted by cost then confidence. The bulletin's low bias and zero conflict are visible beside the neighbour's "hit or miss" band.
- **Advice journal / planning.** A season view with topic, source, advice, decision, outcome. A "plan ahead" hint in the Today card asks three days before a known decision, and the AI cockpit job card shows lag, accuracy band and a human-approved "ask now / wait / faster source" decision at juice 0-1.
- **Request receipt.** In-dialog: question, hours spent, answer day, deadline it must beat, destination; "Ask another" and "Done" beside it. Reuse the **Info desk**, **action dialog** preview/receipt, **suggestions panel**, **inbox**, **schema-driven forms**, **entity pickers** and the **AI cockpit**; no new desk.

## Data and server needs

- Publish `ownerHours`, `lagDays`, `accuracy`, `bias` and `sellsRecommendation` for the bulletin source on the information desk (`observation.ts:3782`; `sensor-plan.ts:244-285`).
- Publish a decision-date field on the question/topic so the UI can compare answer day with deadline; if the engine does not hold one, the timeline must read "no decision date published" rather than inventing it.
- Keep `adviceReads[].confidence`, `errorBand`, `expiresAt`, `ageDays` and `outcomeToDate` (`info-desk.tsx:394-467`) so the reader and journal stay honest.
- Redaction: keep the field truth withheld (`info-desk.tsx:1931-1935`) and never reveal the settled answer early.

## Accessibility

- The brief uses a heading outline; Recommendation and Evidence are separate headings with text, never colour alone.
- The lag timeline has a text alternative naming request day, answer day and deadline; if a date is unpublished, say so.
- Cost, lag and accuracy always appear in one order; larger text must not break layout.
- The ask dialog traps focus and returns it to the advisor card; Escape closes the compare tray (`action-dialog.tsx:264`, `:284`).
- At 360 px the tray, timeline and brief stack to one column with no horizontal overflow; Ask and Compare are 44 px targets; axe reports no serious/critical violations.

## Player mental model and learnability

- **Prerequisites:** the student knows a seasonal decision is ahead, can read a pending request and understands owner-hours.
- **Likely misconception:** slow means useless. The timeline puts request, answer and deadline side by side.
- **First success:** ask one question three days before planting, watch the countdown, read a brief that separates evidence from recommendation.
- **Teaching order:** who the office is, the three-day lag, the owner-hour cost, planning ahead, reading evidence, the journal.
- **Safe practice:** the bulletin is free in cash and reading it never changes farm state (`language.ts:383`), so a first question risks only time.

## Usability risks

- **Asking too late** - prevention: timeline warns before hours are spent; recovery: suggest an earlier ask or a faster source.
- **Acting from the summary and skipping evidence** - prevention: recommendation and evidence sit in separate labelled blocks; recovery: the journal links the outcome back to the section it came from.
- **Trusting a stale bulletin** - prevention: footer date and age always visible; recovery: "ask again" re-queues with the lag shown.
- **The recommended check read as banked** - prevention: "estimate" tag and a withheld-truth note; recovery: the journal reconciles the settled outcome.
- **Disabled Ask with no visible reason** - prevention: the reason is on the button face; recovery: queue for tomorrow with the answer day.

## Emotional experience and pacing

- **Before:** patient, planful curiosity — homework, not an emergency.
- **During:** quiet reading; the office feels careful and unhurried.
- **After:** grounded confidence, or a useful "I should have asked earlier" lesson.
- **Peak and ending:** the brief arriving before the deadline is the peak; the journal's seasonal outcome is the ending. Remove the feeling that three days is dead time.

## Juice and feedback moments

- **Request queued** (level 1): three timeline nodes fill; reduced motion: static timeline with dates; sound: none.
- **Bulletin arrives** (level 2): brief unfolds and Evidence opens; reduced motion: full brief appears; sound: opt-in page turn.
- **Deadline warning** (level 1): answer-after-deadline marked amber; reduced motion: same; sound: none. Policy ceiling from `juice.ts:4-34`.

## Open questions

- Is a three-day lag the right span to teach planning without feeling punitive?
- Do students read the evidence block, or jump straight to the recommendation?
- Should the office ever decline a question as out of scope, and what would that cost?

## Acceptance criteria

- [ ] The three-day lag is understood before requesting advice.
- [ ] The UI warns when the answer arrives after the decision deadline.
- [ ] Recommendation and evidence are separate labelled sections.
- [ ] Zero cash cost and owner-hour cost are both visible.
- [ ] The compare tray shows the trade-off against faster and noisier sources.
- [ ] Duplicate requests never charge twice.
- [ ] Every irreversible action has a preview and confirmation.
- [ ] No raw tool name, bulletin id or JSON appears on the tray or brief.
- [ ] The ask dialog shows hours, three-day lag and answer date before the request.
- [ ] The lag timeline warns on screen when the answer will arrive after the deadline.
- [ ] A missing decision date or owner-hour value reads "not published", never zero.
- [ ] A 360 px render of the brief has no horizontal overflow and axe reports no serious/critical violations.

## Core dependencies (out of scope)

- Seeded advice generation and accuracy/bias draw (engine `info-advice.ts` / `consultation.ts`).
- Owner-hours accounting and the three-day lag delivery.
- Advice-journal outcome tracking and per-source reliability data.
- Publishing a decision date and `ownerHours` on the information desk.
