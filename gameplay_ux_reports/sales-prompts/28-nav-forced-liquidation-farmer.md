# Net worth and forced liquidation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/28-nav-forced-liquidation-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** NAV is a real number in the HUD, the Manual header and the run scorecard, but there is no bucket breakdown, balance sheet or liquidation simulator, and the season outcome is not shown in Guided Farm.

## What the prompt asks for

- A net worth card with the total, the change since last turn, the largest bucket and a liquidation-view toggle.
- A balance sheet with buckets for cash, crops, animals, equipment, land, credits and debt, each with book value, liquidation value, haircut and a note.
- A liquidation simulator with a market-conditions slider and per-bucket haircut estimates, clearly labelled as an estimate.
- An asset item drawer with what it is, how it is valued, comparables and a sell button.
- Season results with rank band, realized versus book value and a "why" list.
- Debt with due dates and consequences, and ranked recovery options when there is a shortfall.
- Warnings when forced-sale value is far below book, when selling realizes a loss and when debt is due.
- The honesty rule: the number on the card is the same number used at scoring.
- An AI cockpit that shows NAV after each decision.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Net worth card with total and delta | partial | partial | partial | HUD header line shows `Cash · Debt · NAV` (`src/_astro/src/components/game/farm-summary.tsx`, `view-model.ts farmHeaderLines`); "Since last turn" shows cash only (`feedback.ts`) |
| Bucket balance sheet with book/liquidation | no | no | no | `FinanceView` carries only `cashCents`, `debtCents`, `operatingLineCents`, `navCents` (`protocol.ts:607`); no bucket view exists |
| Liquidation simulator | no | no | no | No component or engine projection exposed in the session UI |
| Asset drawer with comparables and sell | no | partial | no | `sell_land`, `sell_structure`, `sell_machine` are generic Manual tool forms; `sales.assetSales` (quote, basis, net) exists in `observe.ts` but is unrendered |
| Season results with rank and why | no | no | partial | `FarmScoreView` with opening/terminal `NavBreakdownView` exists on the runs page (`protocol.ts:147`), not in Guided Farm |
| Debt due dates and consequences | partial | partial | no | Journal deadlines tab shows kind, days and amount (`journal-panel.tsx`); no consequences or ranked options |
| NAV after each AI decision | no | no | partial | `AIScreen.tsx` lists runs with `navCents`; `/runs` transcript has tool names only |

## Gaps

- The Guided HUD shows a single NAV number with no composition, so the player cannot tell which bucket moved.
- `FinanceView` has no bucket or liability detail; the engine's NAV breakdown is only used on the run scorecard.
- No balance sheet, liquidation estimate or asset drawer exists in `src/_astro/src`.
- The "Since last turn" card reports cash, messages, alerts and deadlines but not NAV or the largest bucket change.
- Session completion has no in-game results card; the player must leave for `/runs`.

## Proposed UX

- **Net worth card** (Guided Farm, right column): large total, `+$4,200 since last turn`, a mini stacked bar of buckets, and a `Liquidation view` toggle that swaps book for forced-sale values with an `estimate` badge.
- **Balance sheet dialog**: one row per bucket with `Book`, `Liquidation`, `Haircut` and a note; liabilities below in a separate, clearly labelled section with amounts and due dates.
- **Liquidation what-if**: a market-conditions slider (`normal`, `weak`, `forced`) and per-bucket haircut preview; totals update live and are labelled `Estimate only - not a sale offer`.
- **Asset drawer**: item description, valuation method, last comparable sale and `Sell` (opens the normal sale form with a preview).
- **Season results card** at session end: outcome, rank band, realized versus book, and a `What helped / What hurt` list.
- **Debt card**: due dates, amounts and ranked options (`Sell equipment - least damage`, `Take operating line`, `Hold and risk penalty`).
- **Primary flow**: card -> balance sheet -> bucket -> item -> sell or hold -> NAV updates -> season results.

## Data and server needs

- Add a `nav` projection to `TurnContext`: buckets (`id`, `label`, `bookCents`, `liquidationCents`, `haircutPct`, `note`), liabilities (amount, due day, consequence) and total.
- Reuse `FarmScoreView.opening/terminal` `NavBreakdownView` and `terminalNavCents` from the engine; expose a current-day liquidation estimate rather than recomputing in the browser.
- Project `sales.assetSales` (parcels, structures, machines with quote/basis/net) for the asset drawer.
- Add season outcome/rank to the session completion payload or a results endpoint so Guided can render the results card without leaving.
- Redaction: show the basis and buckets; keep rank formulas and internal scoring weights hidden.

## Accessibility

- Positive and negative deltas use plus/minus signs and arrows, not green/red alone.
- Money is tabular, grouped and unit-labelled; the bucket bar has a text table alternative.
- The liquidation slider is keyboard-operable and announces its value.
- Reduced motion disables the value count-up animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Net worth is visible at all times in Guided Farm and updates after every sale.
- [ ] Each bucket shows book and liquidation value with the haircut explained.
- [ ] The liquidation simulator is clearly labelled as an estimate.
- [ ] Season outcomes show the rank and the realized-value basis.
- [ ] Debt is visible with due dates and consequences.
- [ ] A shortfall gives ranked recovery options instead of a dead end.

## Core dependencies (out of scope)

- Haircut percentages, bucket definitions and scoring formulas are engine and scoring calibration.
- What counts as a saleable asset and its realized price is catalog and market truth.
- Rank thresholds and outcome bands are scoring rules; the UI explains them but cannot change them.
