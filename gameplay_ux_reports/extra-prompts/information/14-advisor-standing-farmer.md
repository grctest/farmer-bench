# Advisor standing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/14-advisor-standing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the inbox now renders a `StandingChip` (`journal-panel.tsx:293-306`, `:333`) showing `standing <band>` and `weight ×<n>` when the tool result published `standing`/`standingBand` and `appliedWeighting` (`manager.ts:172-193`, `:272-286`), but there is still no advisor shelf, standing detail card, weighting chip on the Information desk advice row, compare view, decision trail or band movement, and the band shown is the farm's cash/credit band (`advisories.ts:38-51`) or a counterparty reputation band, not a per-advisor track record.

## What the prompt asks for

- An advisor shelf with one card per advisor: a band badge ("Established", "Promising", "Mixed"), a domain line and an age chip for the last advice.
- A standing detail card with the band, confirmed and contradicted tip counts, a small trend line and a plain sentence explaining what moves it.
- An advice row with the recommendation, source, confidence, age and a weighting chip ("weighted by standing: strong").
- A compare view for the same question across advisors with different bands.
- A decision trail linking an advice id, the work order it fed and the settled outcome.
- A standing-weighted recommendation that can change a planting or spraying work order, with the advisor cited.
- Confirmed advice raising a band and contradicted advice lowering it, with a short explanation.
- Honest empty and unavailable states ("No advisors yet...", "This advisor has no published standing. Their advice is shown unweighted.").
- Warnings for a band built on only two tips and for advice older than the crop stage.
- A withheld-truth marker wherever a value is private, and no advice payload, tooltip or journal line that leaks the engine's hidden truth.
- Brief Manual forms for `get_advice`, `get_info_network` and `get_standing` with an advisor picker.
- A brief AI-cockpit advice log with the band, the applied weight and the withheld field.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advisor shelf with band, domain and freshness | no | no | no | No advisor entity or shelf exists; the Information desk lists records and reads (`info-desk.tsx:21-22`, `:663-717`), and advice sources are raw ids (`info-network.ts:54-64`) with no display-name mapping in `_astro/src` |
| Standing band shown with an advice result | partial | partial | no | `StandingChip` renders on inbox entries (`journal-panel.tsx:293-306`, `:333`), but only for `good`/`watch`/`poor` (`:285-291`); Manual renders raw details (`inbox-card.tsx:145-156`); the AI transcript shows calls only (`decision-trace-panel.tsx:158-161`) |
| Weighting chip on the advice row | partial | partial | no | The journal chip shows `weight ×n` (`journal-panel.tsx:297-304`); the Information desk advice row has no weight (`info-desk.tsx:663-717`) even though the tool returns it (`info-advice.ts:397-398`, `:733-734`) |
| Band as word plus meter with sample size | no | no | no | The chip is a one-line `Badge` (`journal-panel.tsx:300-304`); no meter, tip count or trend exists anywhere |
| Standing detail card (evidence, trend, explanation) | no | no | no | No component; `outcomeToDate` is projected (`observe.ts:3508`) but no UI consumes it |
| Compare one question across advisors | no | no | no | One flat advice list (`info-desk.tsx:670-715`); no comparison surface in `components/game/` |
| Advice row with source, confidence, age and weight | partial | partial | no | Source, topic, confidence, age, value and expiry are shown (`info-desk.tsx:675-708`); weight is not; Manual shows the text and raw details (`inbox-card.tsx:132-156`) |
| Apply advice to a work order with the advisor cited | no | no | no | "Request advice" is a standalone tool action (`action-catalog.ts:608-614`); the action dialog has no advisor attribution or seal |
| Decision trail advice -> work order -> outcome | no | no | no | No trail; the decision trace groups calls by round with no result payload (`decision-trace-panel.tsx:158-161`, `:240-269`) |
| Confirmed/contradicted outcomes move the band | no | no | no | No confirm/contradict control or band history; `outcomeToDate` has no consumer (`observe.ts:3508`) and no such vocabulary exists in the UI |
| Hidden truth withheld and marked | partial | partial | partial | The info slice is `advisory-projection` with `settlementInput: false` (`observe.ts:801-804`, `:3444`), but no surface lists published fields or marks a value withheld (no `withheld`/`publishedFields` in `protocol.ts` or the Astro source) |
| Thin-sample and stale-advice warnings | partial | no | no | The advice row shows only the expiry day (`info-desk.tsx:704-708`); the engine has a stale-read alert (`observe-alerts.ts:2835`) but it is not attached to the advice row and there is no sample-size warning |
| Manual forms with an advisor picker | partial | partial | partial | `get_advice` is a schema form with `sourceId`/`topic` (`info-advice.ts:246-269`, `action-catalog.ts:608-614`); `get_standing` is absent from the UI catalog (only `get_market_standing`, `action-catalog.ts:763-764`) |
| AI-cockpit advice log with band, weight, withheld | no | no | partial | The advice call is visible in a run transcript (`AIScreen.tsx:971-986`, `RunDetail.tsx:572`), but the trace has no result, band, weight or withheld marker (`decision-trace-panel.tsx:158-161`) |
| Empty and unavailable states | no | no | no | No advisor surface exists to host "No advisors yet" or "no published standing"; the desk only says "No active advice reads." (`info-desk.tsx:664-667`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance. Guided Farm = the `/` dashboard and its office dialogs; Manual = `/play`; AI cockpit = `/ai` plus the run transcript it links to.

## Gaps

- There is no advisor entity to shelve: an advisor is a source id, not a record, and the Information desk matches records by `/advice|consult|information/` (`info-desk.tsx:21-22`) while rendering raw source ids such as `neighbour_coffee` (`info-desk.tsx:677`, `info-network.ts:54-64`).
- `StandingChip` is inbox-only and sits behind a tab that defaults to "turns" (`journal-panel.tsx:48`) and lists at most ten entries (`journal-panel.tsx:324`); the turns tab shows the same details only as a raw definition list (`journal-panel.tsx:203-224`).
- The chip conflates three different standings: the farm's credit band (`advisories.ts:38-51`), a counterparty reputation band passed through as `standingBand` (`info-advice.ts:791-793`, `reputation.ts:99-106`), and an advisor track record that does not exist. Because `reputationBand` returns `good` and `watch` (`reputation.ts:101-104`), those pass the chip whitelist (`journal-panel.tsx:285-291`) and read as "standing good" with no indication of whose standing it is.
- The weight points the wrong way for a trust reading: `good` is 1, `watch` is 1.25 and `poor` is 1.5 (`advisories.ts:53-57`), so a chip can read "standing poor · weight ×1.5" - a worse band producing a stronger multiplier, because it is a caution weight, not a reliability weight (`advisories.ts:85-91`).
- The Information desk advice row is a read-only list item: it has source, topic, confidence, age, value, expiry and a conflict warning (`info-desk.tsx:675-713`), but no band, weight, advisor name or action.
- `adviceSummaries` keeps only id, source, topic, value, error band, expiry, age, confidence label and conflict (`info-desk.tsx:124-157`); `standingBand` and `appliedWeighting` are discarded even when present in the tool result.
- `AdviceSignalView` (`protocol.ts:754-766`) has no `standingBand`, `appliedWeighting`, `publishedFields` or `withheldFields`, so no component can show them from the typed contract.
- The Information desk projection does not publish standing either: its `projectedFields` list omits it (`observe.ts:3445-3456`) and the per-read mapping stops at confidence (`observe.ts:3490-3509`).
- No compare view, no decision trail and no advisor citation on a work order: the action dialog is generic (`action-catalog.ts:608-614`) and the trace keeps no results (`decision-trace-panel.tsx:158-161`).
- `outcomeToDate` exists per read (`observe.ts:3508`) but nothing consumes it, and there is no confirmed/contradicted control or band history to move.
- No withheld marker exists anywhere; the only honesty signal is the advisory basis label (`observe.ts:801-804`), which the player never sees.
- The glossary has no "standing" or "advisor" entry (none in `glossary.ts`), the closest shown concept is market reputation (`counterparty-panel.tsx:82-116`, `buyer-standing.ts`), and `hints.ts` has no advice hint.
- `get_standing` exists in the tool registry (`observe.ts:1413-1436`) but is not in the UI action catalog, so Manual cannot run it; only `get_market_standing` is listed (`action-catalog.ts:763-764`).

## Proposed UX

- **Advisor shelf** at the top of the Information desk: up to three cards with a face glyph, a human name, a domain line and a band badge; each card is a button with `aria-pressed`, like the existing record rows.
- **Standing detail card** opened from a shelf card: the band as a word plus a three-segment meter with a text value, "7 confirmed · 2 contradicted", a sparkline of the last five band changes, and one sentence: "Standing rises when settled outcomes confirm this advisor and falls when they contradict them."
- **Advice row** inside the card: the claim, the advisor name, a confidence chip, an age chip and a weighting chip that reads "strong / moderate / light" first and reveals "weight 1.25" on demand.
- **Compare strip**: "Compare on this question" pins up to three advice rows side by side, each with its band and weight, so the same question visibly sorts differently.
- **Apply to a work order**: "Use this advice" opens the normal action dialog prefilled for the field, with an advisor seal in the header and a footer line "This recommendation was weighted by Ada's standing (strong)."
- **Decision trail** on the field card: advice, the work order it fed, the settlement day and a confirmed/contradicted stamp; the band change appears beside it with its reason.
- **Withheld truth**: every advice payload gets a footer "Published: claim, confidence, age, weight. Withheld: the engine's true value", with a lock glyph and the word "withheld" where a private value would sit.
- **Warnings** attach to the row, not a toast: "Based on only 2 tips" and "Older than the crop stage (14 days)".
- **Empty/unavailable states**: "No advisors yet. The first one arrives with the morning post on day 2." and "This advisor has no published standing. Their advice is shown unweighted."

## Data and server needs

- A per-advisor projection (name, domain, band, sample size, confirmed/contradicted counts, band history) built from engine data; the client must never derive the band (`advisories.ts:38-51`).
- Extend `AdviceSignalView` (`protocol.ts:754-766`) with `standingBand`, `appliedWeighting`, `publishedFields` and `withheldFields`, using the values already returned by `info-advice.ts:397-398` and `:733-734`.
- Extend the `adviceReads` projection (`observe.ts:3473-3510`) with the band and weight and expose the already-projected `outcomeToDate` to the UI.
- Add `adviceId` and `workOrderId` to inbox entries or a small trail list so the client can join advice to work and outcome without guessing.
- Add advisor display names and domains to the source table projection (`info-network.ts:54-64`); raw ids are not player-facing.
- Keep the hidden truth server-side: no new field may carry the true value, and `redact.ts` rules are extended only if a payload could expose it.

## Accessibility

- Bands are words plus a meter with `aria-valuetext`, never colour alone; the chip already renders text (`journal-panel.tsx:300-304`), but the meter and sample size are missing.
- The weighting chip is a word first ("strong") with the number behind a disclosure; screen readers get "weight 1.25".
- Each advice row reads in order: advisor, band, claim, confidence, age.
- The shelf and detail card are keyboard operable: arrow keys move cards, Enter opens, Escape returns focus to the originating card.
- Reduced motion: the band meter updates in place without a bounce; sound is opt-in and never the only signal.
- "Standing" is explained once in the glossary dialog as "how reliable this advisor has been so far", not as a score.
- The chip's separator and multiplier glyphs (`·`, `×`) should be spoken as words, not punctuation (`journal-panel.tsx:301-303`).

## Player mental model and learnability

- **Prerequisites:** the student knows a track record is evidence rather than proof, and that advice can be biased.
- **Likely misconception:** "A high band means the advisor knows the true value." The detail card must say the band is earned from settled outcomes and that the engine's truth is never shown.
- **First success:** comparing two advisors on one question and seeing the weighting change which advice is emphasized.
- **Teaching order:** who the advisor is -> how standing is earned -> how it weights advice -> how to check the outcome -> how the band moves.
- **Safe practice:** Practice mode (`PlayScreen.tsx:284`) with a replayed advice set and no cash at stake, so a contradicted tip is a lesson rather than a loss.

## Usability risks

- **A band is read as a guarantee** - prevention: the badge says "track record" and always travels with its sample size; recovery: the detail card lists hits and misses and the trend.
- **The weighting is invisible, so standing feels decorative** - prevention: the chip is on every advice row; recovery: the compare strip shows the same question at different weights.
- **The chip's band is mistaken for the advisor's** - prevention: label the owner ("farm standing" vs "buyer standing") and never mix the two in one badge (`journal-panel.tsx:296-303`, `reputation.ts:99-106`); recovery: the detail card shows the advisor's own history.
- **The weight reads as trust when it is caution** - prevention: word it "caution weight" or reverse the presentation so a higher band is not visually weaker (`advisories.ts:53-57`); recovery: the explanation says what the multiplier does.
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

- Advisor standing as a track record does not exist in the engine: advice is explicitly standing-neutral (`info-advice.ts:272`, `:338`, `:401`, `:745`), and the only computed standing is the farm's credit band (`advisories.ts:38-51`) and counterparty reputation.
- Standing computation, advice weighting and the hidden truth are engine-owned; the UI displays the band and weight and never derives either.
- The reputation and price effects attached to standing are engine settlement; the UI shows them only where published.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - There is no advisor entity to shelve: an advisor is a source id, not a record, and the Information desk matches records by `/advice|consult|information/` (`info-desk.tsx:21-22`) while rendering raw source ids such as `neighbour_coffee` (`info-desk.tsx:677`, `info-network.ts:54-64`).
  - `StandingChip` is inbox-only and sits behind a tab that defaults to "turns" (`journal-panel.tsx:48`) and lists at most ten entries (`journal-panel.tsx:324`); the turns tab shows the same details only as a raw definition list (`journal-panel.tsx:203-224`).
  - The chip conflates three different standings: the farm's credit band (`advisories.ts:38-51`), a counterparty reputation band passed through as `standingBand` (`info-advice.ts:791-793`, `reputation.ts:99-106`), and an advisor track record that does not exist. Because `reputationBand` returns `good` and `watch` (`reputation.ts:101-104`), those pass the chip whitelist (`journal-panel.tsx:285-291`) and read as "standing good" with no indication of whose standing it is.
  - The weight points the wrong way for a trust reading: `good` is 1, `watch` is 1.25 and `poor` is 1.5 (`advisories.ts:53-57`), so a chip can read "standing poor · weight ×1.5" - a worse band producing a stronger multiplier, because it is a caution weight, not a reliability weight (`advisories.ts:85-91`).
  - The Information desk advice row is a read-only list item: it has source, topic, confidence, age, value, expiry and a conflict warning (`info-desk.tsx:675-713`), but no band, weight, advisor name or action.
  - `adviceSummaries` keeps only id, source, topic, value, error band, expiry, age, confidence label and conflict (`info-desk.tsx:124-157`); `standingBand` and `appliedWeighting` are discarded even when present in the tool result.
  - `AdviceSignalView` (`protocol.ts:754-766`) has no `standingBand`, `appliedWeighting`, `publishedFields` or `withheldFields`, so no component can show them from the typed contract.
  - The Information desk projection does not publish standing either: its `projectedFields` list omits it (`observe.ts:3445-3456`) and the per-read mapping stops at confidence (`observe.ts:3490-3509`).
  - No compare view, no decision trail and no advisor citation on a work order: the action dialog is generic (`action-catalog.ts:608-614`) and the trace keeps no results (`decision-trace-panel.tsx:158-161`).
  - `outcomeToDate` exists per read (`observe.ts:3508`) but nothing consumes it, and there is no confirmed/contradicted control or band history to move.
  - No withheld marker exists anywhere; the only honesty signal is the advisory basis label (`observe.ts:801-804`), which the player never sees.
  - The glossary has no "standing" or "advisor" entry (none in `glossary.ts`), the closest shown concept is market reputation (`counterparty-panel.tsx:82-116`, `buyer-standing.ts`), and `hints.ts` has no advice hint.
  - `get_standing` exists in the tool registry (`observe.ts:1413-1436`) but is not in the UI action catalog, so Manual cannot run it; only `get_market_standing` is listed (`action-catalog.ts:763-764`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
