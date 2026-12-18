# Debt-spiral / bankruptcy farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Finance desk now shows most of the wall: an Obligations panel with "due date not published" for missing dates (`src/_astro/src/components/game/finance-desk.tsx:1679-1719`), a covenant check day and badge (`:194,268,1122`), pledged lots with lien active/released (`:289-336`), borrowing headroom (`:1232-1255`), and an Emergency credit card with cap, period rate and annual-equivalent percent (`:413-499`). The glossary defines `operating-line`, `covenant` and `covenant-cure` (`src/_astro/src/game/glossary.ts:355-370,1044-1049`). But there is no cash-flow forecast curve with a marked shortfall day, no credit-decision card naming each failing signal, no settlement ticket that posts interest once in a visible order, and the settlement desk honestly says priority order and collateral recovery values are not reported until insolvency exists (`settlement-desk.tsx:660,687`).

## What the prompt asks for

- Credit is explained: a denial names rating/collateral/covenant/capacity and what would change it, with FSA fallback and emergency cap shown.
- Covenants readable: headroom, trigger, remedy and breach cost before a draw.
- Collateral honest: pledged asset shows lien, borrowing base and why it cannot be sold without release.
- Distress itemized: overdraft interest and emergency-loan interest separated as running costs.
- The wall predictable: upcoming obligations and a projected cash flow show the shortfall day with labelled estimates.
- Night posts once: penalties and interest appear once per pass in documented order on a settlement ticket.
- Terminal check consistent: the same bankruptcy reason appears in refusal, snapshot and score at the documented threshold.
- Recovery real: repaying clears the covenant and the run continues.
- Show a deal before commitment: cash before/after, new debt, covenant effect and runway delta with settled/estimate labels.
- End a draw/repayment in an in-dialog receipt with cash/debt before-after and interest per day.
- Keep an unpublished metric as "not published", never zero headroom, and give the terminal dialog Escape/close and a "view season report" secondary.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = some of it exists; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Payables wall by date with overdue pinned | partial | partial | no | Obligations panel with overdue styling and "due date not published" (`finance-desk.tsx:1679-1719`, `:216`) |
| Cash-flow forecast with shortfall day | no | partial | no | No projection curve; `project_cash_flow` is a Manual tool (`src/farmbench/tools/registry/finance.ts:1197-1199`); finance desk regex notes estimates (`:61`) but shows no curve |
| Credit decision with failing signals | partial | partial | partial | Credit line used/limit/drawn/available (`finance-desk.tsx:1176-1211`); no per-signal denial card or flip suggestion |
| Covenant headroom, trigger, remedy, breach cost | partial | partial | no | Covenant check day and badge (`:194,268,1122`); glossary `covenant`, `covenant-cure` (`glossary.ts:370,1044-1049`) |
| Collateral lien, borrowing base, release condition | yes | yes | partial | Pledged lots with `lienReleased` active/released (`:289-336`), borrowing headroom (`:1232-1255`), debt/NAV and collateral coverage gauges (`:852-878`) |
| Distress itemized (overdraft vs emergency interest) | partial | partial | no | Emergency card cap/rate/annual equivalent and cash short (`:413-499`); no separated overdraft interest line |
| Night ticket with once-only postings in order | partial | partial | partial | Settlement desk inspects Ticket vs posted and Ticket net (`settlement-desk.tsx:541-596`); no ordered once-only interest/penalty ticket |
| Terminal reason consistent across surfaces | partial | partial | partial | Defaulted run described as terminal with rating fall (`finance-desk.tsx:685-687`); no single reason across refusal/snapshot/score on one card |
| FSA fallback and emergency cap | partial | partial | no | Emergency cap and annual equivalent shown (`:491-499`); `get_insolvency_status` enabling tool (`:436`); no FSA fallback card |
| Deal before commitment | partial | partial | no | Preview digest/hash (`action-dialog.tsx:516-546`); no cash/debt/covenant/runway block; some tools cannot be previewed (`:427-428`) |
| In-dialog receipt with interest per day | partial | partial | no | Generic receipt stage (`action-dialog.tsx:476-506`); no draw/repayment money lines or "view season report" secondary |
| Honest unavailable state and terminal Escape | partial | partial | no | "due date not published" (`:1716`), "No borrowing base or lien reported" (`:1247`); Escape gated to dirty-discard (`action-dialog.tsx:262-271`) |
| Keyboard, icon+word, units, 360 px | partial | partial | no | Focus trap (`action-dialog.tsx:166`); glossary `operating-line`, `covenant`, `covenant-cure` (`glossary.ts:355-370,1044-1049`) |

## Gaps

- **No cash-flow forecast.** The prompt's centre-piece — a projected balance curve with the first negative day highlighted and every assumption listed — has no client surface; the Obligations panel (`finance-desk.tsx:1679-1719`) lists due items but does not project a shortfall day.
- **No credit-decision card.** Nothing names each failing rating signal, its value and the change that would flip the decision; the desk shows aggregate credit usage (`:1176-1211`).
- **No ordered settlement ticket.** The settlement desk inspects tickets (`settlement-desk.tsx:541-596`) but honestly reports "Priority order is not reported until an insolvency event exists" (`:660`) and "No recovery values are reported for collateral, receivables" (`:687`).
- **Distress not itemized.** The emergency card shows cap/rate (`:491-499`) but no overdraft-vs-emergency interest split or running total.
- **Terminal truth scattered.** Default/terminal copy lives on a loan default (`:685-687`) with no single card giving one bankruptcy reason across refusal, snapshot and score.
- **No deal block or money receipt.** Preview is generic (`action-dialog.tsx:516-546`), and Escape does not dismiss the receipt (`:262-271`).
- **Raw ids on surface.** Payment rows use `collateral_id: lot.lotId` and similar ids (`finance-desk.tsx:336`); the prompt asks for human account/asset names.

## Proposed UX

- **Keep the Finance / Lender / Settlement desk family**; add a cash-flow forecast panel beside Obligations, not a new desk. Draw the projected balance with the first negative day marked in text and every assumption listed beneath, labelled as an estimate and visually distinct from the settled ledger.
- **Credit decision card:** decision, each rating signal with its value, the denial reason and the change that would flip it; offer the FSA fallback where it exists and show the emergency cap as its own line. Reuse credit-line facts (`finance-desk.tsx:1176-1211`) and the `get_insolvency_status` tool (`:436`).
- **Covenant detail and collateral list:** metric, trigger, current value, headroom and remedy with cost; each asset with lien, secured debt and release condition, reusing the existing lien rows (`:289-336`).
- **Payables wall and settlement ticket:** overdue items pinned at top (`:1679-1719`); a ticket showing the Night pass in order with interest/penalty/payment each posting once and a reconcile check. When priority or recovery values are unpublished, keep the honest "not reported until an insolvency event exists" text (`settlement-desk.tsx:660,687`).
- **Draw/repayment dialog:** deal block with cash before -> after, new debt, covenant effect and runway delta, each settled/estimate labelled; receipt repeats it with interest per day and a link to the Night ticket. Give the terminal card Escape, a close button and a "view the season report" secondary; return focus to the Integrity desk.
- **Primary flow:** Finance desk -> Payables wall -> forecast shortfall day -> Lender credit decision -> covenant/collateral -> draw/repay -> Night ticket -> terminal or cleared season. AI cockpit gets a read-only credit-call view with denial reasons.

## Data and server needs

- Publish a projected cash-flow series with assumptions and the first negative day, or show "forecast not published" rather than a guessed curve; keep estimates visually distinct from ledger values.
- Publish per-signal credit decision reasons, FSA fallback availability and the emergency cap on a `DeskViews.finance` slice; keep `redactSeeds`.
- Publish covenant metric/trigger/headroom/remedy and the once-only Night posting order; reconcile to the ledger (`settlement-desk.tsx:541-596`).
- Publish one bankruptcy reason and threshold shared by refusal, snapshot and score, plus liquidation priority and discharge when insolvency occurs; until then keep the honest "not reported" copy (`:660,687`).
- Prefer human account/asset names over `collateral_id`/`lotId` currently printed (`finance-desk.tsx:336`).
- Reuse glossary `operating-line`, `covenant`, `covenant-cure` (`glossary.ts:355-370,1044-1049`) and add first-use explanations for borrowing base, overdraft and runway.

## Accessibility

- Keyboard path: Finance desk -> obligations row -> forecast -> credit card -> draw dialog -> receipt, focus trapped and restored (`action-dialog.tsx:166,282-284`); provide explicit dismiss because Escape is gated (`:262-271`).
- Status is icon + text + colour: ok, watch, breach, terminal; currency in tabular figures with cents where they post and percentages with their basis.
- Estimates (forecast curve) visually distinct from settled ledger values; each assumption listed under the curve; no shaking ledger rows on breach.
- At 360 px the headroom strip wraps into labelled rows, the payable wall scrolls vertically only, and the draw dialog has no horizontal overflow; 44 px credit/repay/close controls, axe clean.

## Player mental model and learnability

- **Prerequisites:** a loan has principal, interest and a due date; cash is not the same as profit.
- **Likely misconception:** more borrowing is more money. Correction: the desk shows interest and covenant cost beside the cash a draw adds.
- **First success:** read the payable wall, see the shortfall day, and repay or renegotiate before it arrives.
- **Teaching order:** payable wall -> forecast -> operating line -> covenant -> collateral -> distress/emergency debt -> terminal path. Reuse glossary `covenant-cure` (`glossary.ts:1044-1049`).
- **Safe practice:** practice mode with a small line; every draw previewed; repayment is reversible advice, not a trap.

## Usability risks

- **NAV read as resale value** - prevention: NAV basis labelled with buckets (`finance-desk.tsx:852-878`); recovery: lender liquidation view shown separately.
- **A lien block mistaken for a bug** - prevention: blocked card names lien, debt and release tool (`:289-336`); recovery: one click to release.
- **An estimate mistaken for a posted number** - prevention: forecast styled differently and labelled; recovery: ticket reconciles to ledger.
- **Emergency debt read as cheap** - prevention: daily interest cost shown, not just principal (`:460-466`); recovery: distress summary total.
- **A missing covenant value read as zero headroom** - prevention: "not published" with source (`:1716,1247`); recovery: covenant card links to ticket.
- **The terminal dialog traps the player** - prevention: always Escape, close and "view season report"; recovery: focus returns to Integrity desk.

## Emotional experience and pacing

- **Before:** alertness, a little pressure.
- **During:** deliberate care reading a covenant or forecast, with the honest temptation of one more draw.
- **After:** relief when a repayment clears a breach; resolve after a terminal ticket that explained itself.
- **Peak and ending:** surviving a due date that looked fatal; an honest insolvency screen that teaches rather than punishes. Remove shame from the terminal screen - it should read as information.

## Juice and feedback moments

- **Payment posts** (level 2): cash and debt rows settle together and delta reads once; reduced motion: final values; sound: soft ledger click, opt-in.
- **Covenant clears** (level 3, milestone): watch badge returns to ok and headroom grows once; reduced motion: static badge; sound: quiet completion, opt-in.
- **Terminal check fires** (level 3, milestone): screen slows, reason and liquidation summary appear together, no fanfare; reduced motion: static summary; sound: none.
- **Shortfall day on forecast** (level 1): day marked with text label, no animation; sound: none.

## Open questions

- How much accounting must a student know before the lender desk teaches rather than terrifies?
- Should the finance desk lead with cash flow or NAV for a first-year student?
- Is the terminal screen a teaching moment, an ending, or a place to restart with context?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A credit denial names each failing signal and the change that would flip it.
- [ ] The payable wall and forecast show the shortfall before it arrives, estimates labelled.
- [ ] Interest and penalties post exactly once per Night and reconcile to the ledger.
- [ ] A lien is visible on the asset and any blocked sale, with the release path.
- [ ] The bankruptcy reason is identical in refusal, snapshot and score.
- [ ] A repayment that clears a covenant is shown clearing it.
- [ ] Accounts, assets and covenants are picked by human name, not `collateral_id`/`lotId` (`finance-desk.tsx:336`).
- [ ] Every money field is bounded, dollar-labelled and defaulted; an unpublished number reads "not published", never zero.
- [ ] A draw's deal block is visible before confirm and repeated in the receipt.
- [ ] The forecast stays visually distinct from settled ledger values with assumptions listed.
- [ ] Credit and terminal dialogs are keyboard-complete with Escape/focus return, 360 px overflow-free and axe clean.

## Core dependencies (out of scope)

- Credit decisions, covenant math, borrowing base and the bankruptcy threshold are engine authority; the UI displays them (`finance-desk.tsx:852-925`).
- Night settlement ordering and once-only posting are dispatcher/finance behaviour; the UI shows the ticket.
- Liquidation priority and debt discharge are FSA/engine settlement; the UI explains the outcome in plain words and keeps "not reported" until an insolvency event exists (`settlement-desk.tsx:660,687`).
- Any number the engine does not publish stays an honest unavailable state, never a UI guess (`finance-desk.tsx:1716,1247`).
