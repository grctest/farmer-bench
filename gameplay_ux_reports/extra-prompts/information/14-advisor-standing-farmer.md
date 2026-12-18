# Advisor standing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/14-advisor-standing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Weakly supported. The dashboard has an advice inbox and a source catalogue, and the engine keeps the hidden truth out of every advice payload, but the one standing surface on the advice path - a journal badge reading "standing watch · weight ×1.25" - shows the farm's own credit standing, not an advisor's track record, and the weight it prints changes nothing in the advice, its error band or any work order. There is no advisor shelf, no standing card, no compare view, no advisor picker, no confirmed/contradicted outcome and no band movement, so the prompt's core loop (notice the shelf → open an advisor → compare → read the weight → act → check the outcome) cannot be played. A student today learns a false lesson: that an advisor's reliability moves with the farm's cash position.

## What the prompt asks for

- An advisor shelf with one card per advisor: band badge ("Established", "Promising", "Mixed"), domain line and an age chip for the last advice.
- A standing detail card: band, confirmed and contradicted tip counts, a trend line and one plain sentence explaining what moves the band.
- An advice row that shows the recommendation, source, confidence, age and a "weighted by standing: strong" chip before the player acts.
- A compare view of the same question across advisors with different bands.
- A Manual advisor picker for `get_advice`, `get_info_network` and `get_standing` showing name, domain and band - never a raw advisor id.
- A question input bounded to the field's current concern, previewing which advisors have an answer.
- A pre-commit deal repeating advisor, band, weight, age and the exact work order that will be queued.
- A receipt after applying: the advisor's seal, the work order in words, the band before and after, and the day; it stays until dismissed.
- A decision trail on the field card linking advice, the work order it fed and the settled outcome; confirmed/contradicted recorded at settlement.
- Standing that visibly rises on confirmed advice and falls on contradicted advice, with a one-line explanation.
- Honest empty and unavailable states ("no advisors yet", "standing not published - advice shown unweighted") and warnings for a thin sample and stale advice.
- No advice payload, tooltip or journal line that reveals the engine's hidden truth; a withheld marker where a value is private.
- Bands as words plus a meter with a text value, screen-reader names that match the visible text, a full keyboard path, 360 px layouts and axe-clean output.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advisor shelf with band, domain and last-advice age | no | no | no | Advisors exist only as rows of a static table: `info-desk.tsx:1690-1788`, fed by `sensor-plan.ts:244-285`; no advisor entity, card or age. |
| Standing detail: band, confirmed/contradicted, trend, explanation | partial | no | no | The only band surface is the journal badge `StandingChip` (`journal-panel.tsx:489-510`, rendered at `:539`) showing the farm's credit band and weight; no counts, trend or explanation. |
| Weighting chip on the advice row | partial | partial | no | Band and weight are published by `get_advice` (`info-advice.ts:398-399`, `:734-735`) but `AdviceSummary` drops them (`info-desk.tsx:127-144`) and `adviceSummaries` ignores them (`:390-496`); the badge appears only after the call in the journal, and as raw keys in the Manual inbox (`inbox-card.tsx:152-163`). |
| Compare one question across advisors | no | no | no | No advice comparison anywhere in `info-desk.tsx`; the nearest precedent is the Market desk's "Compare buyers for lot" (`market-desk.tsx:1271-1299`). |
| Advisor picker (name, domain, band) on the three forms | no | no | no | `get_advice.source` is free text: "Advisor source id; leave blank for free farm guidance" (`action-fields.ts:776-783`); no advice-source options exist in `entity-options.ts`; `get_standing`/`get_info_network` are generic specialist forms (`action-catalog.ts:2694-2716`). |
| Question defaults to the field's concern; previews who can answer | partial | partial | no | Topic is a select that defaults to its first option, Price (`action-fields.ts:277-291`, `action-catalog.ts:2755-2780`); no field-concern default and no "who can answer" preview. |
| Pre-commit deal: advisor, band, weight, age, exact work order | no | partial | no | Guided preview shows only topic/source text plus settlement-shaped lines (`action-dialog.tsx:506-588`; `settlement-preview.ts:63-64`, `:201-209`), so `standing`/`appliedWeighting` never render. Manual's preview ticket lists them as raw "Other" rows (`preview-ticket.tsx:45-54`, `:105-124`). |
| Receipt repeats advisor, band before/after, weight, day | no | partial | no | `ReceiptStage` (`action-dialog.tsx:1043-1133`) uses `receiptLinesFromDetails` (`settlement-preview.ts:37-50`), which drops `standing` and `appliedWeighting`; the monogram party is the first option label, i.e. the topic "Price" (`action-dialog.tsx:969-980`). Manual inbox repeats raw detail keys only. |
| Decision trail: advice → work order → settled outcome | no | no | no | No advice reference in the Field desk (`field-desk.tsx:1329+` has no advice match) or in the decision trace, which reads only tool names and error codes (`decision-trace-panel.tsx:86-103`). |
| Record confirmed/contradicted; band moves | no | no | no | `outcomeToDate` is display-only (`info-desk.tsx:401-468`, `:1936-1970`); the info domain's only track record is the hardcoded rumour-speaker `trackRecord: 'not-recorded'` (`info-network.ts:736-747`, `:780`; `info-desk.tsx:843-849`). |
| Hidden truth withheld and marked | partial | no | no | The engine's advice observation never returns truth (`info-network.ts:404-468`); the row labels the value "estimate" (`info-desk.tsx:1860-1862`) and a collapsed detail plus the drawer carry a Withheld note (`:1931-1935`, `:2314-2317`). No marker in the always-visible row, the Manual raw payload or the cockpit. |
| Empty and unavailable states | partial | no | no | Generic empty text exists (`info-desk.tsx:1822-1826`, `:1691-1694`), but no "no advisors yet" and no "standing not published - shown unweighted" note anywhere. |
| Thin-sample and stale-advice warnings | partial | no | no | Expiry alerts exist ("Advice read expires in N day(s)", `info-state.ts:263-305`) and the row shows age/expiry (`info-desk.tsx:1846-1859`, `:1879-1883`); no sample-size warning and no "older than the crop stage". |
| Band word + meter + sample size; keyboard; 360 px | partial | partial | no | No band or meter exists; the Evidence drawer is built on the Base UI Sheet (`evidence-drawer.tsx:242-299`, `sheet.tsx:1-15`), so Escape and focus handling come from the primitive (unverified static), but its trigger is a 28 px button (`info-desk.tsx:1863-1869`; `button.tsx:25`). |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: the previous report's "the generic receipt prints only `*Cents` fields" finding no longer holds - the receipt is now a `ToolReceipt` fed by `receiptLinesFromDetails` (`action-dialog.tsx:984-1008`, `:1082-1094`), which keeps settlement-shaped non-cash lines (price, quantity, pct, basis, fees; `settlement-preview.ts:37-50`, `:63-77`) and adds a cash before/after span when the engine publishes both (`action-dialog.tsx:1014-1026`), plus a seal and monogram (`:1067-1074`). The previous "no withheld marker" finding is also fixed for the detail disclosure and the drawer: "Withheld: the field truth behind this tip is not published" is now inline (`info-desk.tsx:1931-1935`) and the evidence drawer has a Withheld section (`:2314-2317`). No other prior finding is resolved; every remaining gap below still reproduces against current code.

- [Critical] The standing attributed to advisors is the farm's credit standing. `standingRating` derives good/watch/poor from cash, debt and the operating line (`advisories.ts:38-51`), `get_advice` passes that band and its weight into every result (`info-advice.ts:379-404`, `:734-735`), and `StandingChip` prints "standing watch · weight ×1.25" on the advice inbox entry without naming whose standing it is (`journal-panel.tsx:497-510`, `:539`). A player reading the advice entry will conclude the advisor's reliability follows the farm's cash position. The same word is then reused by `get_standing`, which returns the farm's credit band plus counterparty reputation and community standing in one payload (`observe.ts:1414-1442`).
- [High] The weighting never changes the advice. `STANDING_WEIGHT` is read only into a qualifier sentence (`advisories.ts:53-57`, `:85-91`); the number is echoed as `appliedWeighting` (`info-advice.ts:399`, `:735`) and every path stamps `standingEffect: 'none'` (`info-advice.ts:339`, `:402`, `:746`; `market-advice.ts:97-98`). No advice value, error band, source choice or work-order gate consumes it (`registry-work-orders.ts:991-1057`, `:1035`). The prompt's "see weighting work" and "change a decision" goals cannot succeed.
- [High] No advisor identity or shelf. The catalogue is a five-column table keyed by `titleCase(source.id)` plus its raw `kind`, accuracy, bias, cost and lag (`info-desk.tsx:1690-1788`; `sensor-plan.ts:244-285`) - eight static sources, no face, domain sentence, band, sample size or last-advice age. There is no advisor entity in the records either; `INFO_KIND` only recognises sensor and advice records (`info-desk.tsx:28-29`).
- [High] No outcome recording and no band movement. `outcomeToDate` shows a realized value, error and interval hit per read (`info-desk.tsx:401-468`, `:1936-1970`), but nothing records confirmed/contradicted and no per-advisor band exists to move. The rumour board's `trackRecord` is the literal string `'not-recorded'` (`info-network.ts:736-747`, `:780`), which is the engine admitting no outcomes are persisted.
- [Medium] The advice row drops the band and weight and repeats the raw source id. `AdviceSummary` has no field for `standing` or `appliedWeighting` (`info-desk.tsx:127-144`), `adviceSummaries` ignores them (`:390-496`), and the row prints `row.sourceId` in monospace (`:1835-1837`) while the catalogue above it prints the same source title-cased (`:1738`). The Market desk repeats the pattern: source id in mono, accuracy and bias, no band or weight (`market-depth.tsx:1027-1069`).
- [Medium] No compare surface. One question cannot be put to two advisors side by side; the Info desk has one flat source table and one advice list (`info-desk.tsx:1690-1788`, `:1820-1975`).
- [Medium] The form asks for a raw advisor id. `get_advice` offers a free-text Source with the hint "Advisor source id" (`action-fields.ts:776-783`); the catalogue shows "Crop Consultant", not `crop_consultant`, so even a player who read it cannot map the name to the id. The source's fee and lag are in the catalogue (`info-desk.tsx:1714-1725`) but not beside the field. `entity-options.ts` has no options for `source` - the only advice-related entry is a one-option `signalRef` picker for the current marketing signal (`:212-220`) - and `get_standing`/`get_info_network` have no advisor input at all (`action-catalog.ts:2694-2716`).
- [Medium] No pre-commit deal for advice in Guided Farm. The preview summary is `describeChoice` over the inputs, i.e. "Topic: Price · Source: crop_consultant" (`action-dialog.tsx:508-515`; `action-catalog.ts:2784-2812`), `actionSummaryLines` has no request-advice case (`action-summary.ts:466-484`), and `SettlementDetails` only renders settlement keys with a net (`settlement-preview.ts:201-209`), so the dry run's `standing` and `appliedWeighting` are invisible. Manual shows them, inconsistently, as raw "Other" rows (`preview-ticket.tsx:45-54`, `:105-124`).
- [Medium] The receipt does not repeat the advisor, band or weight. `ReceiptStage` prints a `ToolReceipt` from settlement keys only (`action-dialog.tsx:1043-1133`; `settlement-preview.ts:37-50`, `:63-64`), and `receiptParty` picks the first input option - for `get_advice` that is the topic "Price", not the advisor (`action-dialog.tsx:969-980`). No band before/after and no day are shown.
- [Medium] The AI cockpit shows no band, weight or withheld marker. `TranscriptEntryView` carries only `toolCalls` and `errorCode` (`protocol.ts:607-614`), rendered as names (`RunDetail.tsx:71-96`); the replay observation is raw JSON (`RunDetail.tsx:540-547`), and the report tab is score and release evidence (`RunDetail.tsx:673-713`).
- [Medium] No unavailable state for an unpublished band. There is no "standing not published - shown unweighted" text anywhere, so a missing band is indistinguishable from no advisor at all; the empty copy is generic ("No active advice reads. Ask a source for advice to fill the inbox.", `info-desk.tsx:1822-1826`) and the catalogue empty is one line (`:1691-1694`).
- [Medium] The advice section has no unique accessible name. "Advice reads" appears as the section heading (`info-desk.tsx:1821`), inside the empty paragraph (`:1824`) and inside the field-risk footnote ("...published error band of advice reads only", `:1101-1103`). The previous run's two unexpected failures were strict-mode violations on exactly this text; a player using a screen-reader heading list or a test targeting the section hits the same ambiguity.
- [Low] The advice row's only control is below the touch-target standard. The Evidence button is `size="sm"` (`info-desk.tsx:1863-1869`), which is 28 px tall (`button.tsx:25`), and the "Published detail" summary is a small text target (`:1889-1892`).
- [Low] "Standing" is overloaded across at least seven surfaces and the glossary explains none of them: farm credit (`advisories.ts:38-51`), counterparty reputation (`counterparty-panel.tsx:91-125`), buyer terms (`office-dialog.tsx:353-411`), contractor (`contractor-desk.tsx:622-652`), apiary buyer (`apiary-desk.tsx:171`), community average (`counterparty-panel.tsx:376-404`) and the advice topic labelled "Buyer standing" (`action-fields.ts:284`). The glossary has "Reliability band" (`glossary.ts:932-937`) and a knowledge flag (`:944`) but no "standing", "weight" or "track record".
- [Low] The withheld-truth note is buried. The always-visible advice row only says "estimate" (`info-desk.tsx:1860-1862`); the explanation is inside a collapsed `<details>` (`:1889-1971`, note at `:1931-1935`) and the evidence drawer (`:2314-2317`). The engine itself never publishes truth in the observation (`info-network.ts:404-468`), so this is a labelling gap, not a leak.
- [Low] Stale advice is handled as expiry only, not as crop-stage staleness. `adviceAlerts` warns inside two days of expiry (`info-state.ts:263-305`), and the row shows an age badge and expiry day (`info-desk.tsx:1846-1859`, `:1879-1883`), but nothing compares the advice to the crop stage it would inform.
- [Low] "Advisor" names a different thing in Farm Office History: the prompt-budget tab is labelled "Advisor view" and reviews the model's context window, not a farm advisor (`history-desk.tsx:40`, `:425-444`).
- [Low] The Manual inbox prints raw detail keys and the raw payload. `appliedWeighting`, `standingEffect` and the rest appear as unlabelled key/value pairs (`inbox-card.tsx:152-163`) beside the raw JSON (`:142-151`), because the server copies up to twenty primitive keys verbatim (`manager.ts:337-351`).

## Proposed UX

- **Advisor shelf (Info > Inbox, above Advice reads):** at most three cards, each a `Monogram` (reuse `receipt-celebration.tsx:30-48`) plus a plain name ("Crop Consultant"), a domain line from its kind ("agronomy · paid visit"), a band badge with a word and a meter ("Promising ●●○ · 4 tips"), and an age chip ("last advice 2d"). A "More advisors" row opens the existing source catalogue. Empty: "No advisors yet. The first one arrives with the morning post on day 2."
- **Standing drawer:** opens from a card; band word, meter with its text value, "3 right · 1 wrong", a six-point trend, and one sentence: "Standing moves up when advice you acted on was right and down when it was wrong. It is a track record, not a promise." Unavailable: "This advisor has no published standing. Their advice is shown unweighted." A late-season "Most reliable" ribbon sits on the shelf, not in the drawer.
- **Advice row:** prefix the advisor, then band, weight chip, confidence and age: "Crop Consultant · Promising · weighted by standing: strong (×1.5) · medium confidence · 2d old". The chip's help says the weight changes emphasis, never truth. Replace the mono source id with the display name and keep the id only in a `title`.
- **Compare:** a "Compare advisors" toggle reuses the Market desk's lot-select pattern (`market-desk.tsx:1271-1286`) to pick a second advisor, then shows the same question in two columns with band, weight, claim and band. At 360 px the columns stack with the advisor name repeated in each block.
- **Apply to a decision:** an "Use for a work order" button on the advice row opens the operation form with `signalRef` prefilled (`action-fields.ts:707-712`); the operation gate already reads a delivered signal (`registry-work-orders.ts:991-1057`). The preview repeats advisor, band, weight, age and the exact work order in words.
- **Receipt:** extend the existing `ToolReceipt` with a Standing block - advisor seal, "Sprayed field 2 on Crop Consultant's advice (Promising → Established, weighted strong), day 14" - and keep it until dismissed. The farm-credit band stays a separate line labelled "farm credit standing".
- **Picker:** replace the free-text Source with a select whose options read "Crop Consultant · agronomy · Promising (4 tips)"; the raw id survives only in the option `title`. Give `get_standing` and `get_info_network` the same picker if they gain an advisor argument.
- **Decision trail:** on the field card, list the advice that touched this field, the work order it fed and the settled outcome, each row linked; after settlement the row offers Right/Wrong, and recording it shows "Promising → Established" with a one-line reason.
- **Naming:** call the cash/debt band "credit standing" everywhere (`StandingChip`, `get_standing`) and reserve "standing" for advisors, so the two cannot be read as one.
- **Primary flow:** notice the shelf → open an advisor → read the band and evidence → put one question to two advisors → read the weight chip → queue the work order citing the advisor → record the outcome → watch the band move.

## Data and server needs

- Type the information desk projection: `DeskViews.information` is `unknown` (`protocol.ts:2788`) and the desk parses it with `asRecord` (`info-desk.tsx:1153`) through ad-hoc readers (`sensor-plan.ts:244-285`). A shelf needs a declared `InformationDeskView`.
- Extend the observation projection (`observe.ts:2916-2980`, built at `:4157-4218`) with per-source `displayName`, `domain`, `standingBand`, `sampleSize`, `confirmedCount`, `contradictedCount`, `trend` and `lastAdviceDay`, and per-read `standingBand`/`appliedWeighting` when the engine publishes them. Today `adviceSources` carries accuracy/bias/cost/lag only (`observe.ts:2916-2926`) and `adviceReads` carries no band (`:2927-2967`); the values exist only in `get_advice` results (`info-advice.ts:398-399`, `:734-735`).
- The inbox detail channel is bounded at twenty primitive keys (`manager.ts:337-351`). `get_advice` already returns more than thirty top-level fields in the paid path, so `standingBand` (near the end of the payload, `info-advice.ts:792-794`) is silently dropped from `InboxEntryView.details` (`protocol.ts:3731-3750`). A band the shelf must show needs a named field, not the primitive spill.
- Add advice-source options to the form data: `entity-options.ts` has no entry for `source` (only a one-option `signalRef` for the current marketing signal, `:212-220`) and `action-fields.ts:776-783` has no options. The catalogue is available at `info-economy.ts:133-141` and in the info view.
- Add glossary entries for "standing", "weight" and "track record" beside the existing "Reliability band" (`glossary.ts:932-937`).
- If the cockpit is to show band, weight and a withheld marker, extend `TranscriptEntryView` (`protocol.ts:607-614`) with a bounded call summary or link each call to its inbox entry.
- Never project `pendingAdviceRequests.groundedValue` (`info-advice.ts:660`, `:678`) or the noise draw into any view; the withheld marker should be a constant, not a value derived from truth.
- The eight sources are a static catalogue (`info-network.ts:51-132`), not a roster: there is no unlock, arrival or per-advisor history record to project. The UI can only show what an engine roster publishes.

## Accessibility

- Bands are a word plus a meter whose text value is visible and whose accessible name includes the sample size: "Promising, 4 tips", never colour alone. The existing reliability band on the Town board already does word + dots + published percentage (`info-desk.tsx:804-815`), so reuse that pattern.
- The weight chip reads as "strong", "moderate" or "light" with the number in its accessible name.
- An advice row reads as "Crop Consultant, Promising, market price, 62 ± 8, 2 days old" - today it starts with a raw id and unlabelled badges (`info-desk.tsx:1834-1859`).
- Keyboard: shelf cards in one Tab order, Enter opens the standing card, Escape closes it and returns focus to the advisor. The compare view is arrow-key navigable. The Evidence drawer already uses the Base UI Sheet (`evidence-drawer.tsx:242-299`, `sheet.tsx:1-15`), so Escape and focus return are the primitive's job (unverified static).
- 360 px: the shelf is one card per row. The source catalogue is a five-column table with no horizontal scroll wrapper (`info-desk.tsx:1696-1782`), unlike the sensor table (`:1437`), so it is the first overflow risk. Band chips must be 44 px targets; the current advice control is 28 px (`button.tsx:25`).
- Reduced motion already has a global escape hatch (`global.css:216`, `:263-267`) and sound is opt-in by default (`sfx.ts:48-49`); a band animation must use both.
- Axe results are unverified static - no browser run was made - but the missing band, meter and duplicate "Advice reads" text are the likely serious items.

## Player mental model and learnability

- **Prerequisites:** a track record is evidence, not proof, and advice can be biased. The glossary already teaches that a knowledge flag tightens an advice band (`glossary.ts:944`).
- **Likely misconception:** "a high standing means the advisor knows the true value" - and, worse today, "standing means my credit" because that is the only band shown (`advisories.ts:38-51`). The drawer must say standing is earned from outcomes and the hidden truth is never shown.
- **First success:** compare two advisors on one question and see the weight change which claim is emphasized.
- **Teaching order:** who the advisor is → how standing is earned → how it weights advice → how to check the outcome → how the band moves.
- **Safe practice:** Practice mode with a replayed advice set and no cash at stake.

## Usability risks

- **A band is read as a guarantee** - prevention: the band word, sample size and "track record, not a promise" sit together; recovery: the drawer lists hits and misses.
- **The weighting is invisible, so standing feels decorative** - prevention: the chip is on every advice row and in the pre-commit deal; recovery: the compare view shows one question at two weights.
- **Trust risk: the band looks like a secret engine score, or the farm's credit band is mistaken for the advisor's** - prevention: attribute every band ("farm credit standing" vs "Crop Consultant standing") and show what moves each; recovery: the history is open to inspection.
- **A hidden truth leaks through a tooltip or journal line** - prevention: list the published fields and mark the rest withheld in the visible row; recovery: report the leak with the advice id.
- **Apply is disabled with no visible reason** - prevention: the button says why on its face and the shelf names an advisor who can help; recovery: switch advisor from the row.
- **An estimate dressed as settled: the weight is read as a guarantee** - prevention: the chip says "weighted by standing", never "recommended because true", and confidence stays beside it; recovery: the drawer shows hits and misses.
- **Mobile overflow in the compare view** - prevention: columns stack at 360 px with the advisor name repeated; recovery: the drawer collapses to one advisor at a time.

## Emotional experience and pacing

- **Before:** comfortable skepticism - "who do I trust with this question?" Today the player instead faces a form that asks for an advisor id they cannot know.
- **During:** the pleasure of weighing people you have come to know. Today the only feedback is a generic receipt plus a badge with a weight that has no consequence.
- **After:** a quiet sense of having made the call yourself. Today the call is made from a cash-derived band, so the feeling is that an invisible hand chose.
- **Peak and ending:** the peak is a trusted advisor being right on a hard call; the ending is a shelf that reads like a relationship map. Remove the feeling that an invisible hand is choosing for you.

## Juice and feedback moments

- **Band rises** (level 2): the badge ticks up with the existing `fb-stamp` (`global.css:174-176`), the meter fills to its new value; reduced motion: static badge and meter; sound: `playSfx('success')`, opt-in (`sfx.ts:4-32`, `:48-49`).
- **Weighted advice applied** (level 2): the work order gains the advisor's `Monogram` seal on its receipt (`receipt-celebration.tsx:30-48`); reduced motion: the seal simply appears; sound: none.
- **Season ribbon** (level 3): the most reliable advisor earns a ribbon on the shelf, once, with the sample size beside it; reduced motion: static ribbon; sound: `playSfx('milestone')`, opt-in.
- The decision surface itself (advice row, standing drawer, compare) stays at level 1: no stamp, no sound while the player is deciding.

## Open questions

- Do students understand "standing" better than "reputation" or "trust" - and does the farm's credit band need a different word entirely?
- Should the weight be a word, a number, or both?
- How much of the band's history should be visible before it feels like a spreadsheet?
- If the engine cannot publish a per-advisor track record, is the honest unavailable state ("shown unweighted") enough for the shelf to feel like a relationship map, or is a band without a sample worse than no band?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Unmet:** the only standing surface is a raw-key badge (`journal-panel.tsx:497-510`) and the advice form asks for a raw id (`action-fields.ts:776-783`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. **Met generically, unmet for the advice deal:** Details → Review → confirm exists (`action-dialog.tsx:470-505`), but the preview omits advisor, band, weight and age (`settlement-preview.ts:63-64`).
- [ ] The result is visible in the journal/inbox and can be inspected. **Met:** inbox text and details (`manager.ts:197-229`, `journal-panel.tsx:539`) and the Info desk advice row with its Evidence drawer (`info-desk.tsx:1820-1975`, `:2206-2386`).
- [ ] Every advisor shows a standing band and the advice row shows the weight applied. **Unmet:** no advisor band exists; the badge shows the farm's band after the call (`journal-panel.tsx:497-510`) and the advice row has neither band nor weight (`info-desk.tsx:1830-1888`).
- [ ] No advice payload reveals the engine's hidden truth. **Met with a caveat:** `adviceObservation` never returns truth (`info-network.ts:404-468`) and the row is labelled "estimate" (`info-desk.tsx:1860-1862`), but the withheld explanation is only in a collapsed detail and the drawer (`:1931-1935`, `:2314-2317`).
- [ ] A standing-weighted recommendation can change a real work order. **Unmet:** the weight never enters a work-order gate (`advisories.ts:85-91`; `registry-work-orders.ts:991-1057`, `:1035`). Advice signals can gate operations, but not because of standing.
- [ ] Confirmed and contradicted outcomes visibly move the band. **Unmet:** no verdict is recorded and no per-advisor band exists (`info-desk.tsx:401-468`; `info-network.ts:736-747`).
- [ ] No raw advisor id, tool name or JSON appears on the shelf, advice row or standing card; ids live only in a hover title or the Manual form. **Unmet:** the raw id is printed in mono on the advice row (`info-desk.tsx:1835-1837`) and in the Market desk signal (`market-depth.tsx:1030-1032`); there is no shelf or standing card.
- [ ] The standing band is always shown with its sample size and a word, never colour or a bare meter. **Unmet:** no band or meter is rendered anywhere.
- [ ] The advice row shows the advisor, band, weight and age before the work order is queued, and the receipt repeats them after. **Unmet:** only age is shown (`info-desk.tsx:1846-1859`); the receipt drops band and weight (`action-dialog.tsx:1043-1133`).
- [ ] A keyboard-only player can reach the shelf, open a standing card, compare two advisors and Escape back to the shelf with focus restored. **Unmet:** no shelf, card or compare view exists. The Evidence drawer alone is keyboard-operable through the Base UI Sheet (`evidence-drawer.tsx:242-299`, `sheet.tsx:1-15`; unverified static).
- [ ] A test names the weighting behaviour: the same question yields different emphasis for two different bands. **Unmet:** tests cover the chip text (`journal-panel.test.ts:33-48`), the cash-derived band (`advisory-standings.test.ts:9-57`; `enh-slice-23.test.ts:194-220`) and advice age/confidence (`info-desk.test.ts:78-87`); none compares two bands.

## Core dependencies (out of scope)

- A per-advisor track record, band computation, advice weighting and the hidden truth are engine-owned; the UI displays the band and the weight and derives neither.
- Whether the weight should change an advice value, its error band or a work-order gate is an engine design decision; today `STANDING_WEIGHT` feeds only a qualifier string (`advisories.ts:53-57`, `:85-91`) and every path declares `standingEffect: 'none'` (`info-advice.ts:339`, `:402`, `:746`).
- The advisor roster, arrival and unlock schedule ("the first one arrives on day 2"), and any season-long trend are engine state the UI cannot invent.
- The reputation and price effects attached to standing are engine settlement; the UI shows them where published.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
