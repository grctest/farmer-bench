# Advisor standing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/14-advisor-standing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already computes a standing band and a weighting, publishes both on `get_advice`, and the inbox renders a band/weight chip on the result; but there is no advisor shelf, no standing detail, no compare view, no pre-commit weighting chip, and the standing the player can actually see is the farm's credit band or a counterparty's trust score, not an advisor's track record.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/14-advisor-standing-farmer.e2e.ts` · 10 expected · 2 unexpected · 0 flaky · 177 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every advisor shows a standing band and the advice row shows the weight applied | gap holds | gap: the source catalog shows accuracy, bias, cost and lag, but no advisor carries a standing band and no advice row shows a weight applied - A2: the only band is the farm's own credit standing, and A1: standingWeight is interpolated into prose only [assertion: Error: expect(locator).toBeVisible() failed] |
| No advice payload reveals the engine's hidden truth | gap holds | gap: the withheld-truth marker exists only inside a per-tip Evidence drawer, which cannot be opened without an advice row; no always-visible payload boundary marks the truth withheld - A3 also persists the request-time truth as groundedValue in canonical state [assertion: Error: expect(locator).toBeVisible() failed] |
| A standing-weighted recommendation can change a real work order | gap holds | gap: no advice row is weighted by standing and no recommendation is linked to a work order - A1 shows the weight never enters an advice value, source choice, error band or work-order gate, and get_advice reports standingEffect: none [assertion: Error: expect(locator).toBeVisible() failed] |
| Confirmed and contradicted outcomes visibly move the band | gap holds | gap: no advice outcome can be marked confirmed or contradicted, so no band can move - there is no per-advisor track record at all (A2), only the farm credit band [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw advisor id, tool name or JSON appears on the shelf, advice row or standing card;… | gap holds | gap: the catalog prints each source id (title-cased) plus its raw kind, and the advice row repeats the raw source id in monospace; there is no standing card [assertion: Error: expect(locator).toBeVisible() failed] |
| The standing band is always shown with its sample size and a word, never colour or a… | gap holds | gap: no standing band or meter is rendered, so no band word or sample size accompanies one - the band that exists is derived from cash, debt and the operating line (advisories.ts:38-51), with no advisor sample behind it [assertion: Error: expect(locator).toBeVisible() failed] |
| The advice row shows the advisor, band, weight and age before the work order is queued,… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-information--ff187-receipt-repeats-them-after-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-information--ff187-receipt-repeats-them-after-/error-context.md) |
| A keyboard-only player can reach the shelf, open a standing card, compare two advisors… | gap holds | gap: there is no advisor shelf or standing detail card to open, compare or Escape back from [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the weighting behaviour: the same question yields different emphasis for… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-information--376fa-is-for-two-different-bands-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-information--376fa-is-for-two-different-bands-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The advice row shows the advisor, band, weight and age before the work order is queued,…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements:.
- **New truth** - `A test names the weighting behaviour: the same question yields different emphasis for…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements:.



### Notes

- Both unexpected failures (2 tests) share one cause: `office.getByText('Advice reads')` is ambiguous - it resolves to 3 elements: the `<h3>` heading `Advice reads`, the paragraph `No active advice reads. Ask a source for advice t…`, and the paragraph `Flags that could apply to a field: none published…` whose full text includes `...flags tighten the published error band of advice reads only...`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- An advisor shelf with one card per advisor: band badge, domain line and an age chip for the last advice.
- A standing detail card: band, confirmed/contradicted counts, trend line and a plain sentence about what moves it.
- An advice row that shows the recommendation, source, confidence, age and a "weighted by standing" chip before the player acts.
- A compare view of the same question across two advisors with different bands.
- A picker for Manual advisor forms showing name, domain and band - never a raw advisor id.
- A decision trail linking advice, the work order it fed and the settled outcome, with confirmed/contradicted recorded at settlement.
- A receipt after applying that repeats advisor, band before and after, work order in words and the day.
- Standing that visibly rises on confirmed advice and falls on contradicted advice.
- Honest empty and unavailable states ("no advisors yet", "standing not published - advice shown unweighted").
- Warnings for a thin sample ("band based on only two tips") and stale advice ("older than the crop stage").
- Never a hidden truth in an advice payload, tooltip or journal line; a withheld marker where a value is private.
- Bands as words plus a meter, keyboard paths, 360 px layouts and screen-reader names that match the visible text.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advisor shelf with band badges | no | no | no | No shelf exists; advisors appear only as rows in the Info desk source catalog (`info-desk.tsx:1688-1786`) and as advice reads (`:1828-1887`) |
| Standing band with history and trend | partial | partial | no | Band and weight are published (`info-advice.ts:383-404`) and shown only as an inbox chip (`journal-panel.tsx:353-366`); `get_standing` returns the farm's credit band (`observe.ts:1416-1438`) |
| Weighting chip on the advice row | partial | no | no | `appliedWeighting` is in the tool payload (`info-advice.ts:398`) but `AdviceSummary` drops it (`info-desk.tsx:126-143,389-495`); no chip before commitment |
| Compare one question across advisors | no | no | no | The source catalog is one flat table (`info-desk.tsx:1695-1781`); advice reads are one list (`:1828-1851`) |
| Evidence and sample size behind a band | partial | partial | no | Accuracy and bias per source are shown (`info-desk.tsx:1752-1765`); no sample size, no confirmed/contradicted counts |
| Record a confirmed/contradicted outcome | no | no | no | `outcomeToDate` is displayed read-only (`info-desk.tsx:117-143,401-466`); nothing writes a standing verdict back |
| Advisor picker by name, domain, band | no | partial | no | `get_advice` asks for a free-text "Advisor source id" (`action-fields.ts:740-747`); source id prints in mono (`info-desk.tsx:1834-1836`) |
| Ask a question with the field's concern as default | partial | partial | no | Topic select and delivered-signal ref (`action-fields.ts:740-747`); no concern default and no preview of who can answer |
| Pre-commit deal: advisor, band, weight, age, exact work order | no | no | no | The dialog previews the call generically (`action-dialog.tsx:457-539`); no standing fields appear |
| Receipt after applying | partial | partial | no | The generic receipt prints only `*Cents` fields (`action-dialog.tsx:905-934`); the inbox chip repeats band and weight (`journal-panel.tsx:415`) |
| Hidden truth withheld and marked | no | no | no | No withheld marker; source accuracy and bias are fully printed (`info-desk.tsx:1752-1765`) |
| Empty and unavailable states | partial | partial | no | "No active advice reads" (`info-desk.tsx:1821-1825`); no "no advisors yet" and no "shown unweighted" note |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The visible band is not the advisor's. `standingRating` derives good/watch/poor from cash, debt and the operating line (`advisories.ts:38-51`), `get_standing` returns exactly that plus reputation and community (`observe.ts:1416-1438`), and `advisorAdvice` only consumes the farm band and turns it into a multiplier (`advisories.ts:66-111`). No advisor track record is computed anywhere.
- The weight is published but never surfaced in the advice row. The signal path carries `standingBand`, `standingEffect: 'none'` and `advisoryOnly` (`info-advice.ts:338-341`), and the free-guidance path returns `standing` and `appliedWeighting` (`:392-404`), but `AdviceSummary` has no field for either (`info-desk.tsx:126-143`) and `adviceSummaries` ignores them (`:389-495`).
- Advisors have no identity. The source catalog prints `titleCase(source.id)` with its kind, accuracy, bias, cost and lag (`info-desk.tsx:1688-1786`); there is no face, no domain sentence, no band, and the advice read repeats the raw `sourceId` in mono (`:1834-1836`).
- The form asks for a raw id: `source: { label: 'Source', hint: 'Advisor source id; leave blank for free farm guidance.' }` (`action-fields.ts:740-747`). A student has no way to know which id is an advisor, let alone its band.
- Nothing sits before commitment. The Info desk lists reads after they exist (`info-desk.tsx:1820-1851`); the review stage shows a generic dry-run outcome (`action-dialog.tsx:457-539`) with no advisor, band, weight, age or exact queued work order.
- There is no compare surface, no decision trail from advice to work order, and no standing detail. The advice evidence drawer shows source id, accuracy, bias, cost, lag, observed day, age and expiry (`info-desk.tsx:2222-2330`) - useful, but a record, not a relationship.
- A high band can never be challenged. `outcomeToDate` shows realized value, error and interval hit per advice read (`info-desk.tsx:401-466`), but there is no confirmed/contradicted receipt and no band movement, so the shelf could never fall.
- Three unrelated "standing"s compete for the word: the farm's credit band (`advisories.ts:38-51`), counterparty standing in the People desk (`counterparty-plan.ts:495-533`) and buyer standing in the office dialog (`office-dialog.tsx:341-399`). The glossary defines none of them, though it defines a reliability band for rumour sources (`glossary.ts:931-938`).
- Trust risk: if the engine treats an advisor's true accuracy as private, the source table is already the leak the prompt forbids (`info-desk.tsx:1752-1765`). If it is public, the standing band must be derived from it and explained beside it, or the player sees two unexplained trust numbers.

## Proposed UX

- **Advisor shelf**: a compact row of at most three advisor cards at the top of the Info desk inbox, each with a monogram, plain name ("Ada"), domain line ("market prices · weather"), a band badge with a three-dot meter, a sample line ("8 tips · 6 right") and an age chip for the last advice. No fourth card: overflow is a "More advisors" link to the catalog table.
- **Standing drawer**: opens from a card and shows the band word, the meter with its text value, confirmed vs contradicted counts, a six-point trend sparkline, and one plain sentence: "Moves up when advice you acted on was right; down when it was wrong."
- **Advice row**: above the button that opens the advice form, show the advisor's name, band, weighting chip ("weighted ×1.25 · strong"), confidence and age. The chip's tooltip says the weight changes emphasis, not truth.
- **Compare**: a "Compare" toggle splits the advice row into two columns for the same question, each with its band, weight and claim; at 360 px the columns stack with the advisor name repeated on each block.
- **Decision trail**: on the field card, a short list of advice that touched this field, the work order it fed and the settled outcome, each row linked. After settlement the row offers "Right" / "Wrong" (or the engine's own verdict when published), and recording it shows "Promising → Mixed" with a one-line reason.
- **Advisor picker**: replace the free-text source with a select whose options read "Ada · market · Established (8 tips)"; the raw id survives only in the option's title.
- **Withheld marker**: where the engine publishes no band or sample size, the card says "Standing not published - advice shown unweighted" instead of leaving a blank.
- **Primary flow**: notice the shelf -> open an advisor -> read the band and its evidence -> ask the same question of two advisors -> read the weight chip -> queue the work order citing the advisor -> record the outcome -> watch the band move.
- **Empty state**: "No advisors yet. The first one arrives with the morning post on day 2." **Unavailable**: "This advisor has no published standing. Their advice is shown unweighted."

## Data and server needs

- Project the existing `get_advice` fields (`standing`, `appliedWeighting`, `standingBand`) into `DeskViews` (`protocol.ts:2352-2408`) so the shelf renders without spending a round; `info-advice.ts:383-404` already builds them.
- A real track record needs per-source confirmed/contradicted counts and a band derived from them. Today `AdvisorReport.standing` is the farm's credit band (`advisories.ts:21-27,38-51`), so either rename that field `creditStanding` or add `advisorTrackRecord` sourced from advice outcomes.
- Keep `get_standing` as the farm's credit read (`observe.ts:1416-1438`) and add a separate advisor read (a `get_advisor_standing` tool or an `advisor` argument) for the Manual form.
- An advice outcome already exists as `outcomeToDate` (`info-desk.tsx:401-466`); a standing update needs the engine to accept the confirmed/contradicted verdict and re-derive the band at settlement, then publish it.
- Add "standing", "reliability band" and "weight" to the glossary (only `reliability-band` exists, `glossary.ts:931-938`).

## Accessibility

- Bands are words plus a three-dot meter whose accessible name is "Established, 8 tips", never colour alone.
- The weighting chip reads as "strong", "moderate" or "light", with the number available in its accessible name.
- An advice row reads as "Ada, Established, market price, 62 ± 8, 3 days old" to a screen reader.
- The shelf and drawer are one Tab order; Enter opens the standing card and Escape returns focus to the advisor card.
- The compare view is arrow-key navigable and announces the two advisor names on entry.
- Reduced motion: the band meter settles without a bounce and the trend line is static.
- At 360 px the shelf is one card per row, band chips are 44 px targets, and compare columns stack with no horizontal overflow.
- "Standing" is explained once as "how reliable this advisor has been so far" and never conflated with credit standing.

## Player mental model and learnability

- **Prerequisites:** a track record is evidence, and advice can be biased; the knowledge-flag glossary entry already teaches that advice has an error band (`glossary.ts:939-944`).
- **Likely misconception:** "A high standing means the advisor knows the true value." The drawer says standing is earned from outcomes, and the withheld marker says the underlying truth is not shown.
- **First success:** comparing two advisors and seeing the weight change which claim is emphasized.
- **Teaching order:** who the advisor is -> how standing is earned -> how it weights advice -> how to check an outcome -> how the band moves.
- **Safe practice:** Practice mode with a replayed advice set and no cash at stake.

## Usability risks

- **A band is read as a guarantee** - prevention: the band word, sample size and "track record, not a promise" sit together; recovery: the drawer lists hits and misses.
- **The weighting is invisible, so standing feels decorative** - prevention: the chip is on every advice row; recovery: the compare view shows one question at two weights.
- **A hidden truth leaks through a tooltip or journal line** - prevention: list the published fields and mark the rest withheld; recovery: report the leak with the advice id.
- **Trust risk: the band looks like a secret engine score** - prevention: the drawer explains what moves it and shows the evidence; recovery: the history is open to inspection.
- **Apply is disabled with no visible reason** - prevention: the button says why on its face and the shelf names an advisor who can help; recovery: switch advisor from the row.
- **An estimate dressed as settled: the weight is read as a guarantee** - prevention: the chip says "weighted by standing", never "recommended because true", and confidence stays beside it; recovery: the drawer shows hits and misses.
- **Mobile overflow in the compare view** - prevention: the two columns stack at 360 px with the advisor name repeated; recovery: the drawer collapses to one advisor at a time.

## Emotional experience and pacing

- **Before:** the comfortable skepticism of asking around at the kitchen table.
- **During:** the pleasure of weighing people you have come to know.
- **After:** a quiet sense of having made the call yourself.
- **Peak and ending:** the peak is a trusted advisor being right on a hard call; the ending is a shelf that reads like a relationship map. Remove the feeling that an invisible hand is choosing for you.

## Juice and feedback moments

- **Band rises** (level 2): the badge ticks up with a small stamp; reduced motion: static badge; sound: a short warm chime, opt-in.
- **Weighted advice applied** (level 2): the work order gains the advisor's small seal; reduced motion: the seal appears; sound: none.
- **Season ribbon** (level 3): the most reliable advisor earns a ribbon on the shelf; reduced motion: static ribbon; sound: a brief fanfare, opt-in.

## Open questions

- Do students understand "standing" better than "reputation" or "trust"?
- Should the weight be a word, a number, or both?
- How much of the band's history should be visible before it feels like a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every advisor shows a standing band and the advice row shows the weight applied.
- [ ] No advice payload reveals the engine's hidden truth; an unpublished value is marked withheld.
- [ ] A standing-weighted recommendation can change a real work order.
- [ ] Confirmed and contradicted outcomes visibly move the band.
- [ ] No raw advisor id, tool name or JSON appears on the shelf, advice row or standing card; ids live only in a hover title or the Manual form.
- [ ] The band is always shown with its sample size and a word, never colour or a bare meter.
- [ ] The advice row shows advisor, band, weight and age before the work order is queued, and the receipt repeats them after.
- [ ] A keyboard-only player can reach the shelf, open a standing card, compare two advisors and Escape back to the shelf with focus restored.
- [ ] A test names the weighting behaviour: the same question yields different emphasis for two different bands.

## Core dependencies (out of scope)

- Advisor track-record computation, advice weighting and the hidden truth are engine-owned; the UI displays the band and the weight and derives neither.
- The reputation and price effects attached to standing are engine settlement; the UI shows them where published.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
