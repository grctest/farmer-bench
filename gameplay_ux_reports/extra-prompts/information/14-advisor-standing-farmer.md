# Advisor standing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/14-advisor-standing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine computes an advisor standing band and an applied weight (`advisories.ts:66-111`, `info-advice.ts:398`) and the Information desk lists advice reads with source, topic, value and expiry (`info-desk.tsx:646-689`), but no dashboard surface shows a band, a weighting chip, a standing detail card or a decision trail, and the wire advice view carries no standing field (`protocol.ts:748-760`).

## What the prompt asks for

- An advisor shelf with one card per advisor: a band badge, a domain line and an age chip for the last advice.
- A standing detail card: the band, confirmed and contradicted tip counts, a small trend and a plain sentence about what moves it.
- An advice row that shows the recommendation, source, confidence, age and a weighting chip such as "weighted by standing: strong".
- A compare view for the same question across advisors with different bands.
- A decision trail linking advice, the work order it fed and the settled outcome.
- The ability for a standing-weighted recommendation to change a planting or spraying work order.
- Band movement when an outcome is confirmed or contradicted, with a short explanation.
- Honest empty and unavailable states ("No advisors yet...", "This advisor has no published standing. Their advice is shown unweighted.").
- Warnings for a band built on two tips and for advice older than the crop stage.
- A withheld-truth marker wherever a value is private, and no advice payload, tooltip or journal line that leaks the engine's hidden truth.
- Brief Manual forms for `get_advice`, `get_info_network` and `get_standing` with an advisor picker.
- A brief AI-cockpit advice log with the band, the applied weight and the withheld field.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advisor shelf with band, domain and freshness | no | no | no | `info-desk.tsx:28-34` offers only Sensors, Subscriptions, Forecasts, Strip trials and Consultations chips; no advisor entity or shelf component exists |
| Standing band with its evidence and trend | no | no | no | Advice reads show id, source, topic, value, expiry and conflict only (`info-desk.tsx:121-167`); `AdviceSignalView` has accuracy and bias but no band (`protocol.ts:748-760`) |
| Weighting chip on the advice row | no | no | no | The engine returns `appliedWeighting` (`info-advice.ts:398`, `:734`) and `standingBand` (`:340`); `adviceSummaries` drops both (`info-desk.tsx:121-167`) |
| Compare one question across advisors | no | no | no | There is a single flat advice list; no comparison surface exists anywhere in `components/game/` |
| Hidden truth withheld and marked | partial | partial | partial | The info slice is labelled `advisory-projection` with `settlementInput: false` (`observe.ts:2448-2455`), but no screen lists published fields or marks a private one as withheld |
| Band framed as a track record, not a guarantee | no | no | no | No standing card exists; `glossary.ts` has no advisor or standing term |
| Standing-weighted advice changes a work order | no | no | no | Request advice is a generic action (`action-catalog.ts:597-602`); the work-order dialog never cites an advisor |
| Confirmed/contradicted outcomes move the band | no | no | no | Reads carry `outcomeToDate` (`observe.ts:3449-3452`) but there is no confirm/contradict control and no band history |
| Empty and unavailable states | no | no | no | No advisor surface exists to host them |
| Warnings for thin sample and stale advice | no | no | no | The advice row shows only the expiry day (`info-desk.tsx:675-679`) |
| Manual forms with an advisor picker | partial | partial | partial | `get_advice` appears as a generic schema form (`action-catalog.ts:597-602`); there is no advisor picker or brief |
| Cockpit advice log with band and withheld marker | no | no | partial | The decision trace shows tool calls and rejections with codes (`decision-trace-panel.tsx:158-160`, `:282-285`); it has no band, weight or withheld fields |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- There is no advisor entity in the dashboard at all: `INFO_KIND` matches advice and consultation records (`info-desk.tsx:21-22`), but an advisor is a source, not a record, so the shelf has nothing to render.
- The advice row is a read-only list item, not an actionable row: it has no weighting chip, no confidence chip, no age chip and no link into a work order (`info-desk.tsx:653-686`).
- The frontend advice summary keeps only six fields. Accuracy, bias, confidence, lag days and `outcomeToDate` are published by `observe.ts:3440-3455` but discarded by `adviceSummaries` (`info-desk.tsx:121-167`).
- `AdviceSignalView` (`protocol.ts:748-760`) has no `standingBand`, `appliedWeighting` or `publishedFields`/`withheldFields`, so even a perfect component could not show them without a protocol change.
- `get_standing` is farm and counterparty standing, not advisor standing (`tools/registry/observe.ts:1413-1438`); the Neighbours desk and `counterparty-panel.tsx:82-116` showing counterparty standing could actively mislead a student into thinking that is the advisor score.
- No decision trail links an advice id to a work order and its outcome; the decision trace groups calls by round but keeps no advisor attribution (`decision-trace-panel.tsx:158-160`).
- There is no band movement: nothing consumes `outcomeToDate`, and no confirmed/contradicted vocabulary exists in the UI or protocol.
- The glossary has no entry explaining "standing"; the closest concept, `buyer-standing.ts`, is a market reputation, a different mental model.
- `hints.ts` has no advice hint, so the action dialog gives no guidance about what standing means when a student requests advice.
- Nothing marks a withheld value. The player cannot tell an unpublished number from a missing one, which is exactly the leak-vs-honesty distinction the prompt cares about.

## Proposed UX

- **Advisor shelf** at the top of the Information desk: up to three compact cards, each with a face glyph, name, domain line ("Agronomy · credit"), a band badge ("Established", "Promising", "Mixed") and a freshness chip ("advice 2 days old"). Cards are buttons with `aria-pressed`, like the existing record rows.
- **Standing detail card** opens from a shelf card: the band as a word plus a three-segment meter with a text value, "7 confirmed · 2 contradicted", a sparkline of the last five band changes, and one sentence: "Standing rises when settled outcomes confirm this advisor and falls when they contradict them."
- **Advice row** inside the detail card: the claim, the source, a confidence chip, an age chip and a weighting chip. The chip reads "weak / moderate / strong" and reveals "weight 0.85" on demand, never the reverse.
- **Compare strip**: a "Compare on this question" control pins up to three advice rows side by side, each with its band and weight, so the same question visibly sorts differently.
- **Apply to a work order**: "Use this advice" opens the normal action dialog prefilled for the field, with an advisor seal (small glyph + name) in the header and a footer line "This recommendation was weighted by Ada's standing (strong)."
- **Decision trail** on the field card: advice, the work order it fed, the settlement day and a confirmed/contradicted stamp once the day settles; the band change is shown beside it with its reason.
- **Withheld truth**: every advice payload gets a footer "Published: claim, confidence, age, weight. Withheld: the engine's true value." A lock glyph and the word "withheld" appear wherever a private value would otherwise sit.
- **Warnings** attach to the row, not a toast: "Based on only 2 tips" and "Older than the crop stage (14 days)".
- **Empty state**: "No advisors yet. The first one arrives with the morning post on day 2." **Unavailable**: "This advisor has no published standing. Their advice is shown unweighted."

## Data and server needs

- Extend `AdviceSignalView` (`protocol.ts:748-760`) with `standingBand: 'good' | 'watch' | 'poor' | null`, `appliedWeighting: number | null`, `publishedFields: string[]` and `withheldFields: string[]`; the engine already produces the band and weight (`info-advice.ts:340`, `:398`).
- Extend the `adviceReads` projection consumed at `info-desk.tsx:125-146` with the already-published `accuracy`, `bias`, `confidence`, `lagDays` and `outcomeToDate` (`observe.ts:3440-3455`), plus a `band` and `weight` when the engine attaches them.
- Add an advisor list to the Information desk projection (`desks.information`, `protocol.ts:943`) with per-advisor confirmed/contradicted counts and band history; never derive the band in the client.
- A compare view needs no new engine work if each read carries its band and weight; it needs stable advisor ids and a question key.
- The decision trail needs `adviceId` and `workOrderId` on inbox entries or a small trail list, so the client can join them without guessing.
- Keep the hidden truth server-side: no new field may carry the true value, and `redact.ts` provenance rules should be extended only if a payload could expose it.

## Accessibility

- Bands are words plus a meter with `aria-valuetext`, never colour alone; "Established/Promising/Mixed" are the visible labels.
- The weighting chip is a word first ("strong") with the number behind a disclosure; screen readers get "weight 0.85".
- Each advice row reads in order: advisor, band, claim, confidence, age.
- The shelf and detail card are keyboard operable: arrow keys move cards, Enter opens, Escape returns focus to the originating card.
- Reduced motion: the band meter updates in place without a bounce; sound is opt-in and never the only signal.
- "Standing" is explained once in the glossary dialog as "how reliable this advisor has been so far", not as a score.

## Player mental model and learnability

- **Prerequisites:** the student knows a track record is evidence rather than proof, and that advice can be biased.
- **Likely misconception:** "A high band means the advisor knows the true value." The detail card must say the band is earned from settled outcomes and that the engine's truth is never shown.
- **First success:** comparing two advisors on one question and seeing the weighting change which advice is emphasized.
- **Teaching order:** who the advisor is → how standing is earned → how it weights advice → how to check the outcome → how the band moves.
- **Safe practice:** Practice mode (`PlayScreen.tsx:136`, `:400-403`) with a replayed advice set and no cash at stake, so a contradicted tip is a lesson rather than a loss.

## Usability risks

- **A band is read as a guarantee** - prevention: the badge says "track record" and always travels with its sample size; recovery: the detail card lists hits and misses and the trend.
- **The weighting is invisible, so standing feels decorative** - prevention: the chip is on every advice row; recovery: the compare strip shows the same question at different weights.
- **A hidden truth leaks through a tooltip or journal line** - prevention: published fields are listed and everything else is marked withheld; recovery: the player can report a leak with the advice id from the row.
- **Trust risk: the band looks like a secret engine score** - prevention: the detail card explains what moves it and shows the evidence; recovery: the full history is inspectable.

## Emotional experience and pacing

- **Before:** the comfortable skepticism of asking around at the kitchen table.
- **During:** the pleasure of weighing people you have come to know, one question at a time.
- **After:** a quiet sense of having made the call yourself, with the receipt.
- **Peak and ending:** the peak is a trusted advisor being right on a hard call; the ending is a shelf that reads like a relationship map. Remove the feeling that an invisible hand is choosing for you.

## Juice and feedback moments

- **Band rises** (level 2): the badge ticks up one segment and stamps; reduced motion: static badge; sound: a short warm chime, opt-in.
- **Weighted advice applied** (level 2): the work-order header gains the advisor's seal; reduced motion: seal appears; sound: none.
- **Season ribbon** (level 3): the most reliable advisor earns a ribbon on the shelf after the year closes; reduced motion: static ribbon; sound: a brief fanfare, opt-in.

## Open questions

- Do students understand "standing" better than "reputation" or "trust"?
- Should the weight be a word, a number, or both - and does the number invite false precision?
- How much band history can be shown before the detail card turns into a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every advisor shows a standing band and every advice row shows the weight applied.
- [ ] No advice payload, tooltip or journal line reveals the engine's hidden truth; withheld values are marked.
- [ ] A standing-weighted recommendation can change a real work order, with the advisor cited.
- [ ] Confirmed and contradicted outcomes visibly move the band and leave a readable reason.

## Core dependencies (out of scope)

- Standing computation, advice weighting and the hidden truth are engine-owned; the UI displays the band and weight and never derives either (`advisories.ts:9-27`).
- The reputation and price effects attached to standing are engine settlement; the UI shows them only where published.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
