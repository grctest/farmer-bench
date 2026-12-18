# The market analyst - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-23-market-analyst.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with strong raw material and no assembled experience. The Info desk publishes an advisor source catalog with accuracy, bias, cost, lag and owner-hours columns (`src/_astro/src/components/game/info-desk.tsx:1690-1783`; `src/_astro/src/game/sensor-plan.ts:260-285`), an advice-signal log with a `value ± errorBand`, source, conflict ("advisor may profit from this"), accuracy and expiry (`info-desk.tsx:2238-2260`; `src/_elysia/app/src/protocol.ts:1306-1318`), and an explicit honesty disclosure: "The engine has no advisory slice on the wire (path, claimed value, settled delta, status or receipt) … Advice reads live in the Info desk" (`src/_astro/src/components/game/integrity-desk.tsx:963-968`). The generic `get_advice` chore exists (`src/_astro/src/game/action-catalog.ts:848-854`). But the prompt's product — a comparison tray of three sources with plain bands, a request dialog stating fee/lag/hours on the button, a one-page report with a confidence band and "what this does not guarantee", a freshness chip with the word "stale", a pinned recommendation in the sale dialog, and a journal comparing advice price to sale price — does not exist as a surface. Advice is a table row, not a decision ritual.

## What the prompt asks for

- Distinguish fact (today's price), forecast (probability) and recommendation (paid judgment).
- Fee, one-day lag, three-day freshness and owner-hours visible before buying advice.
- Analyst honesty: it does not sell the commodity it recommends.
- Compare the paid analyst with free sources; decide whether the fee is worth it.
- Tie advice to real marketing choices: spot, co-op contract, basis, forward contract, buyer reputation.
- Say plainly when advice cannot change a settlement in this build.
- Advisors comparison tray, request dialog, report reader, freshness chip, marketing decision dialog, buyer reputation card, marketing journal, empty states.
- Receipt: report opens with "Fee charged: $500", confidence band, freshness date and pinned recommendation together.
- AI cockpit job card with fee, lag, confidence and sell/hold decision.
- Accessibility: keyboard-navigable comparison, bands in words, freshness in text+date, 360 px stacking, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advisor comparison with cost/accuracy/lag | partial | partial | no | source catalog `info-desk.tsx:1696-1783`; `AdviceSourceRow` `sensor-plan.ts:260-285` |
| No-conflict badge | partial | partial | no | "sells what it recommends" flag `info-desk.tsx:1747-1751`; conflict text `:1884-1888` |
| Request dialog with fee/lag/hours on button | no | partial | no | generic `get_advice` `action-catalog.ts:848-854`; `source` hint `action-fields.ts:778-781` |
| Report reader with confidence band and disclaimer | no | partial | no | signal log `value ± errorBand` `info-desk.tsx:2238-2241`; no reader page |
| Freshness chip ("stale" + exact date) | partial | partial | no | "Expires day N" `info-desk.tsx:1880-1883`; `expiresDay` `protocol.ts:1316` |
| Report receipt with fee line | no | no | no | no receipt; advisory ledger says no slice `integrity-desk.tsx:963-968` |
| Apply to sale / contract with report pinned | no | no | no | generic sale surfaces; no pin |
| Buyer reputation card | partial | partial | no | standing/reputation rows `counterparty-plan.ts:508-614`; buyer card `buyer-card.tsx` |
| Marketing journal advice vs price at sale | no | no | no | advisory rows are call records `integrity-desk.tsx:975-988`; no comparison |
| "Information only in this season" label | no | no | no | no such copy; advisory/forecast labels are generic (`preview-ticket.tsx:56`) |
| Forecast vs fact distinction | partial | partial | no | `basis: 'estimated'` `info-desk.tsx:2241`; market desk shows settled prices `market-desk.tsx:490` |
| Second opinion / not enough cash fallback | partial | partial | no | second-opinion refusal `language.ts:154`; free sources in catalog |
| Empty states ("No reports yet") | no | no | no | no advisor empty state in Info desk beyond "No advisor terms published" `:1691-1694` |
| AI fee/lag/confidence/sell-hold job | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |

## Gaps

- Advice is not on the Market desk. `market-desk.tsx` publishes commodity prices and a store/sell recommendation (`market-desk.tsx:490`, `:534-608`) but no "Need a read?" card; the advisor data lives in the Info desk (`info-desk.tsx:1154-1162`).
- The request button hides the cost. `get_advice` has a topic picker and a free-text `source` hint (`action-fields.ts:776-783`); the catalog has cost/owner-hours (`sensor-plan.ts:260-285`) but they are not on the button ("$500 and 0.25 owner-hours, report tomorrow").
- No report reader. The closest is the signal log's `value ± errorBand` and "Published detail" expander (`info-desk.tsx:2238-2260`); there is no headline, "what could change this" list or "what this does not guarantee" footer.
- No freshness chip with the word "stale." The UI says "Expires day N" (`info-desk.tsx:1880-1883`); `expiresDay` is published (`protocol.ts:1316`) but not rendered as "fresh/use today/stale".
- No receipt. The advisory ledger openly states the engine publishes no advisory slice with a receipt (`integrity-desk.tsx:963-968`), so the fee and the read are never seen together.
- No "information only" disclosure and no outcome comparison. Advisory rows are call records with a state witness (`integrity-desk.tsx:975-988`), not advice-vs-sale comparisons.
- Buyer reputation is scattered. `counterparty-plan.ts:508-614` renders standing/band/terms, but there is no brand card tied to a marketing decision.
- No AI confidence view (`decision-trace-panel.tsx:86-103`).

## Proposed UX

- **"Need a read?" card on the Market desk** and **Advisors comparison tray** (reuse the catalog table at `info-desk.tsx:1696-1783`): three cards — Market analyst ($500, 1-day wait, 3-day useful window, "usually right", no conflict badge), Extension bulletin (free, slow, solid), Neighbour coffee (free, fast-ish, noisy). Each card's cost, lag and accuracy band are in words, not a bare percentage.
- **Request dialog**: topic picker (from `FIELD_OPTIONS['adviceTopic']`), commodity picker from held lots, fee, owner-hours, one-day lag and freshness countdown; the confirm button itself reads "$500 and 0.25 owner-hours, report tomorrow" (`action-fields.ts:776-783` needs the projected cost on the label).
- **Report reader** (new page): headline outlook, confidence band in words plus a range ("likely between $4.20 and $4.85"), "what could change this" list, buyer-reputation notes, and a "what this does not guarantee" footer. A visible "Fee charged: $500" line, freshness date and pinned recommendation travel with it.
- **Freshness chip**: green "fresh, 3 days left", amber "use today", red "stale — request again" with the exact date; apply buttons disable on stale and offer a one-click re-request with the fee restated (`info-desk.tsx:1880-1883` supplies the date).
- **Marketing decision dialog**: sell spot / co-op / CSA / food hub with the report pinned beside the price table; where the build cannot settle an advanced instrument, show "information only in this season" instead of a fake button.
- **Marketing journal**: each decision with advice used, price at request, price at sale and the difference — the fee judgment. Reuse the advisory rows at `integrity-desk.tsx:975-988` but add the comparison.
- **AI cockpit**: job card with fee, lag, confidence and sell/hold decision, juice 0-1.

## Data and server needs

- Publish an advisor comparison projection with plain-language accuracy bands, lag, fee and owner-hours on the Market desk surface; the fields exist in `sensor-plan.ts:260-285` but are only rendered in the Info desk.
- Publish a request preview with fee, hours, lag and freshness on the action label; `action-fields.ts:776-783` currently has no such fields.
- Publish a report object with headline, confidence band, "what could change this", reputation notes and a disclaimer, plus a fee line; today only `AdviceSignalView` exists (`protocol.ts:1306-1318`).
- Publish a freshness state with a "stale" label and exact date, not just `expiresDay`.
- Publish a "settlement support" flag per recommendation so the UI can say "information only" where appropriate; the advisory ledger says no delta/receipt slice exists (`integrity-desk.tsx:963-968`).
- Publish advice-vs-sale journal pairs (price at request, price at sale) for the outcome review.
- Publish buyer reputation alongside the marketing decision; `counterparty-plan.ts:508-614` already computes it.
- Redaction: report/signal ids and lot ids are hover titles; sources and lots have human names.

## Accessibility

- Keyboard path: Market desk → Advisors tray (arrow keys move between source cards in order) → topic picker → confirm; Escape closes and returns focus to the tray (`action-dialog.tsx:264`, `:312-314`).
- Confidence bands described in words ("likely between $4.20 and $4.85") as well as drawn; `basis: 'estimated'` is already attached to the signal (`info-desk.tsx:2241`).
- Freshness uses text and date, never colour alone; the chip's accessible name includes "stale" when red.
- All prices show cents and a per-unit label; charts have table alternatives. Reduced motion: the report appears with the band already drawn.
- At 360 px the three cards, report and marketing dialog stack in one column with no horizontal overflow; Request and Apply buttons are 44 px targets; axe clean with the report reader and dialog open.

## Player mental model and learnability

- **Prerequisites:** the student can read today's elevator price, knows a lot can be sold or contracted, and has seen sale lines in the marketing journal.
- **Likely misconception:** a paid forecast is a promise. The reader must label the analyst's ~0.60-accuracy output as a probability with a confidence band beside today's settled price; today the signal is a table row with an `errorBand` (`info-desk.tsx:2238-2241`).
- **First success:** request one read on a ready lot, see the $500 fee and one-day lag in confirm, then apply the report to a sell dialog with the recommendation pinned.
- **Teaching order:** free sources → fee and lag → forecast vs fact vs recommendation → basis and contracts → buyer reputation → outcome review.
- **Safe practice:** the compare tray and an "information only" report let the student rehearse; a hold decision costs nothing irreversible.

## Usability risks

- **Buying advice without noticing fee/hours** - prevention: request button states "$500 and 0.25 owner-hours, report tomorrow"; recovery: pending card can be cancelled before delivery.
- **Applying a stale report** - prevention: chip turns red with the exact date; recovery: apply buttons disable and offer "request a fresh read".
- **Treating a recommendation as a guarantee** - prevention: headline carries a confidence band and disclaimer; recovery: journal places forecast beside price at sale.
- **A price with no unit read as dollars** - prevention: every price carries per-unit label and cents; recovery: marketing dialog repeats the unit beside quantity.
- **Trust risk — estimate dressed as settled** - prevention: `basis: 'estimated'` on every signal (`info-desk.tsx:2241`) and an explicit "no settled delta published" disclosure (`integrity-desk.tsx:963-968`); recovery: show the settled sale price in the journal.
- **The stale state hidden behind a red dot** - prevention: chip says "stale" and the date; recovery: one-click re-request with fee restated.

## Emotional experience and pacing

- **Before:** a small, real lump of uncertainty before a big sale — "should I hold?".
- **During:** focused comparison of cost, wait and confidence; the fee should feel like a decision, not a button.
- **After:** quiet vindication, or an honest "the market moved" that teaches without shame.
- **Peak and ending:** the report landing in the inbox is the peak; the journal's advice-vs-sale line is the ending. Remove any feeling that the analyst lost the student money.

## Juice and feedback moments

- **Report delivered** (level 2): the inbox envelope opens into a one-page brief and the confidence band draws in; reduced motion: brief with band already drawn; sound: opt-in paper rustle.
- **Fee charged** (level 1): the ledger line slides into the cash strip with the exact $500; reduced motion: instant update with a highlight; sound: none.
- **Outcome review** (level 2): the journal draws advice price and sale price as two bars; reduced motion: two numbers and their difference; sound: none.

## Open questions

- Is $500 the right fee to make the analyst worth considering but not automatic for a first-season student?
- Should free sources show a confidence band too, or are "solid" and "hit or miss" enough?
- Which report line do students act on first — the headline, basis note or buyer-reputation note?

## Acceptance criteria

- [ ] A student can compare the paid analyst with free sources on cost, wait and usefulness.
- [ ] The fee and one-day lag are shown before the request and charged exactly once.
- [ ] The report is clearly a forecast with a confidence band, not a guarantee.
- [ ] A stale report cannot be applied and the UI offers a fresh request.
- [ ] Advice that cannot change a settlement is labelled information only.
- [ ] The marketing journal shows whether the advice beat the price at request time.
- [ ] Every irreversible action has a preview and confirmation; no raw tool name, report id or JSON appears.
- [ ] The request control states fee and owner-hours in its own label.
- [ ] Every price shows cents and a per-unit label; the band is words plus a range.
- [ ] The report arrives with fee line and freshness date together.
- [ ] At 360 px the report reader has no horizontal overflow and axe is clean.
- [ ] A test would fail if the "stale" state or the information-only label disappeared.

## Core dependencies (out of scope)

- The accuracy/bias draw and the actual quality of the generated forecast are engine-owned; the UI shows the published band (`info-desk.tsx:2238-2241`).
- Price-spike, supply-shock, basis and buyer-standing data come from the market simulation; settlement support for options/HTA is not modelled.
- Owner-hours accounting and the scheduler's Night delivery are engine systems; the advisory-ledger disclosure must remain honest (`integrity-desk.tsx:963-968`).
