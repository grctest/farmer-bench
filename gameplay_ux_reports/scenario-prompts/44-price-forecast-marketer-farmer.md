# Price-forecast marketer farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/44-price-forecast-marketer-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The dashboard already separates what the player believes from what the engine publishes: the Info desk names each advice source, bias ("Conflict disclosed: this specialist sells what it recommends"), freshness and a reliability word+dots band (`src/_astro/src/components/game/info-desk.tsx:298-347`, `:599-608`), computes per-topic forecast counts and mean absolute error (`src/_astro/src/game/sensor-plan.ts:547-588`), and shows sensors, subscriptions and strip trials with expiry and coverage (`src/_astro/src/components/game/info-desk.tsx:1148-1176`). The Market desk publishes cash bids with change arrows, recent closes, futures curves and an itemized settlement estimate (`src/_astro/src/components/game/market-desk.tsx:283-304`, `:810-962`). Missing are the dated forecast form, the MAE/RMSE/bias calibration panel (only MAE is derived), the plan sheet with revision history and coherence grade, and a no-information control season. Prices, shocks and calibration math are engine truth.

## What the prompt asks for

- Read the market honestly: current prices, seasonal/report context, noisy cash bids, weight-class advice, inventory and delivery windows.
- Buy information wisely: advice with source bias and freshness, sensors/subscriptions that reduce noise for their cost, and a value-of-information estimate before spending.
- Forecast and be scored: submit dated forecasts with bounded retention; see MAE, RMSE and bias when the market closes.
- Run a marketing plan: record/revise/inspect a plan with crop, acres, share validated and a coherence-grade explanation.
- Time sales on the market rhythm: report days, seasonal steps, shocks and competitor effects visible before the sale.
- Execute well: graded-lot quotes, delivery bookings, receivables, missed-window penalties and once-only settlement.
- Reconcile the information bet across accurate, inaccurate and no-information seasons.
- Deal visible before commitment: cost/net, cash after and an estimate-labelled value of information beside each choice.
- In-dialog receipt that stays until dismissed, with "Do another" back to the same desk.
- Accessibility: keyboard desk→card→dialog, non-color price moves, units everywhere, text summaries for charts, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cash bid + change arrow + seasonal context | partial | partial | no | Price board with `Change` arrow/sign and sparkline; no report-count label (`src/_astro/src/components/game/market-desk.tsx:283-304`, `:306-348`). |
| Advice source/bias/freshness | yes | yes | no | `AdviceSummary` reads source, `ageDays`, `expiresDay`, `conflictOfInterest`, bias (`src/_astro/src/components/game/info-desk.tsx:127-144`, `:390-470`). |
| Info shop cards (cost, scope, freshness, VOI) | partial | partial | no | Sensors/subscriptions via `sensorRows`, `subscriptionPlans`, `subscriptionStatus`; no VOI chip (`src/_astro/src/game/sensor-plan.ts:84`, `:214`, `:305`). |
| Value-of-information estimate | no | no | no | No VOI projection exists; `infoHints` only lists published facts (`src/_astro/src/components/game/info-desk.tsx:100-116`). |
| Submit a dated forecast | partial | yes | no | `forecast` action exists with no dedicated form (`src/_astro/src/game/action-catalog.ts:842-847`). |
| Calibration (MAE/RMSE/bias) | partial | partial | no | `forecastSkill` computes MAE + counts only, no RMSE/bias panel (`src/_astro/src/game/sensor-plan.ts:539-588`). |
| Marketing plan + revision history + coherence grade | no | no | no | No plan sheet; farm-plan panel is whole-farm, not marketing (`src/_astro/src/components/game/finance-desk.tsx:698-827`). |
| Report calendar / rhythm | partial | partial | no | `reportDaysOf` derives report days; no calendar surface (`src/_astro/src/components/game/info-desk.tsx:498-520`). |
| Sale wizard, lot picker, net | partial | partial | no | Market desk opens a sale action; `settlementEstimate` reads quantity×price, no graded-net wizard (`src/_astro/src/components/game/market-desk.tsx:246-262`, `:818`). |
| Receivables / collections | partial | partial | no | `receivablesByBuyer` and buyer card show outstanding receivables (`src/_astro/src/components/game/buyer-card.tsx:94-103`). |
| Missed-window standing / penalty | partial | partial | no | Buyer card shows delivery standing and miss penalty (`src/_astro/src/components/game/buyer-card.tsx:39-92`). |
| "Not published" honesty for stale/noisy data | yes | yes | no | "No hit rate to show", "reliability not published", "not a quote" copy throughout (`src/_astro/src/components/game/info-desk.tsx:750-773`, `:844-845`). |
| AI cockpit info/market job view | no | no | partial | Decision trace lists calls/rejections, no forecast/sale deltas (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No forecast form or scored-close panel.** The `forecast` action is a generic schema form (`src/_astro/src/game/action-catalog.ts:842-847`); `forecastSkill` computes only counts and MAE (`src/_astro/src/game/sensor-plan.ts:539-588`), so RMSE, bias and "closes on report day N" cannot be shown.
- **No value-of-information figure.** Cards list cost and coverage but no estimate with assumptions (`src/_astro/src/components/game/info-desk.tsx:100-116`).
- **No marketing plan sheet.** Nothing validates crop/acres/share or keeps revisions and a coherence-grade explanation.
- **Raw tool name on a player surface.** The consult card prints `Next: {enablingTool}` verbatim (`src/_astro/src/components/game/info-desk.tsx:350-353`); the herd/info record rows use `font-mono` ids and "Copy id" (`src/_astro/src/components/game/info-desk.tsx:1292-1335`).
- **No report-day calendar or rhythm label.** `reportDaysOf` exists but is not surfaced as a dated calendar with shocks/competitor effects (`src/_astro/src/components/game/info-desk.tsx:498-520`).
- **No no-information control season** to set the estimate beside realized timing.
- **No dedicated sale wizard** with graded quote, delivery window and once-only settlement receipt (`src/_astro/src/components/game/market-desk.tsx:818`).

## Proposed UX

Reuse the Info desk, Market desk, shared `ActionDialog`, `Receipt`, `CalendarStrip`, `EvidenceDrawer`, plan queue and inbox — no new desk.

- **Timing header** on the Market desk: cash bid with arrow+word, report countdown, last forecast score, plan progress, inventory ready and receivables due, reusing the existing chip header (`src/_astro/src/components/game/market-desk.tsx:995-1006`).
- **Information shop** reuses Info desk cards: each sensor/subscription/advice row already shows cost, scope, freshness, bias and reliability band. Add a "value of information · estimate" chip with its assumptions inline, and keep the conflict-of-interest note (`src/_astro/src/components/game/info-desk.tsx:340-347`).
- **Forecast card / calibration panel**: a New Forecast form with a bounded value in the variable's unit (unit chip), date bounded to the scoring window and defaulted to next report close, current bid beside the field as the default. The calibration panel lists open forecasts as "closes on report day N" with an empty score, and closed ones with error metrics plus a table view of the error chart. Replace the raw-tool "Next:" copy with a labeled action button.
- **Plan sheet**: crop/acres/share validated, monthly targets vs actual sales, timestamped revisions and a one-line "what the coherence grade measures", reusing schema-driven forms and the plan queue.
- **Report calendar** via `CalendarStrip`: report days, remaining window, shocks in play and a note if the rhythm is disabled; steps appear before a sale.
- **Sale wizard**: lot picker with head/grade/ready, bounded quantity defaulted to saleable amount, graded quote, outlet comparison, fees, net, delivery booking and a settlement receipt that repeats the preview lines exactly (`src/_astro/src/components/game/market-desk.tsx:246-262`).
- **Season review**: information spend, forecast accuracy and realized timing separated, with an honest no-information comparison line.
- **AI cockpit strip**: `info purchase / forecast / report-day step / sale call · cost · score · rejected code`, linked to decision-trace rows.

**Mode standard.** Guided Farm makes forecasting feel like calibration, not luck: level 2 when a score settles or a sale ticket posts, level 1 on the quiet decision surfaces (the forecast form, the plan sheet, the value-of-information card) where no animation may compete with reading a number. Manual is a fast workspace at level 1 — tabular bids, inline validation, no ticking ticker behind a form — so an expert can write a forecast and execute a sale without ceremony. The AI cockpit is level 0–1 observability: each info purchase, forecast submission and report-day step appears as a factual call with its cost and rejected code, never as a "correct prediction" celebration. Forecasts are always the player's own, visually distinct from engine bids, and the "does not move prices" note plus an autonomy label stay legible through every treatment. The same receipt and ticket components serve all modes with only tone and intensity changed.

## Data and server needs

- Project an information desk view (mounted as bounded `information` at `src/_elysia/app/src/sessions/observation.ts:3782`) that includes advice reads with source/bias/freshness/outcome, sensors, subscriptions and advice sources (`src/_astro/src/game/sensor-plan.ts:260-305`).
- Publish forecast records with subject, dated close, value, resolved flag and error; extend calibration to RMSE and bias when the engine has them, otherwise show "not published" rather than deriving.
- Publish a value-of-information estimate with its assumptions (noise, horizon), labeled estimate.
- Publish the marketing plan with crop/acres/share, targets, actuals, revisions and a coherence grade; publish report days, shocks and competitor effects.
- Publish graded-lot quotes, delivery windows, standing and penalties, and receivables.
- Keep prices, report-day steps, shocks, advice bias, calibration math and settlement in the engine; forecasts never feed prices.
- Redaction/privacy: ids are farm-internal; show instrument name, scope and unit on player surfaces, ids only in disambiguators (`src/_astro/src/components/game/info-desk.tsx:1292-1335` is the current violation).

## Accessibility

- Keyboard path: Market/Info desk → card → dialog → confirm, focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- No color-only price moves: `Change` uses sign + word + color (`src/_astro/src/components/game/market-desk.tsx:283-293`); noisy/stale badges are words in accessible names.
- Units everywhere: `$/bu`, `¢/bu`, `%`, `bu`, dates written out; `formatValue` adds `/unit` and tabular figures (`src/_astro/src/components/game/info-desk.tsx:60-66`).
- Error/sparkline charts have text summaries and a table toggle (`src/_astro/src/components/game/market-desk.tsx:306-348`).
- Reduced motion stops ticking/count-ups; values appear final.
- 8th-grade copy; basis, report day, noise, calibration, MAE and value of information explained on first use (handbook chips).
- At 360 px the header, forecast card and sale wizard stack with no horizontal overflow; pickers/steppers ≥44 px, accessible names match visible labels ("Submit forecast", "Buy sensor"), axe clean with each dialog open.

## Player mental model and learnability

- **Prerequisites:** prices move; better information can improve a decision; a prediction can be wrong and measured.
- **Likely misconception:** the price board is truth, advice is free, or a good forecast makes money by itself. The shop shows source bias/freshness, the forecast card separates score from sale, and the season review is the correction.
- **First success:** submitting one forecast and seeing it scored after the report.
- **Teaching order:** read a bid → sell a load → write a forecast → see the score → buy information → run a plan through a report day.
- **Safe practice:** practice mode; info purchases previewed with value; a forecast is free to be wrong; sales previewed before confirm.

## Usability risks

- **Advice trusted as neutral truth** — prevention: name source, bias hint, freshness; recovery: calibration of your own forecasts shows error.
- **Forecast thought to move the market** — prevention: card is yours, "does not move prices" note; recovery: report-day step shown separately.
- **Value of information read as promised return** — prevention: "estimate" label with assumptions; recovery: season review sets it beside realized timing.
- **Trust risk — a bid read as the settled price** — prevention: label noisy bid with a range and change arrow; recovery: itemized settlement ticket shows each fee.
- **Disabled-option risk** — a sensor already covered by a subscription stays listed, disabled with "already covered by your subscription" and the net value; recovery: overlap shown on the card.

## Emotional experience and pacing

- **Before:** curiosity and humility — the market owes you nothing.
- **During:** focus of reading signals, spending carefully and committing to a forecast.
- **After:** satisfaction when the score matches your sense; learning when it does not.
- **Peak and ending:** the first report day where forecast and sale both make sense is the peak; the season review comparing informed vs uninformed timing is the ending. Remove the illusion of clairvoyance.

## Juice and feedback moments

- **Forecast scored** (level 2): error settles onto the card with a comparison to your average; reduced motion: final value; sound: soft pencil tick, opt-in.
- **Report-day step** (level 1): bid ticks one notch with a neutral tone; reduced motion: value + arrow; sound: none.
- **Sale settled** (level 2): ticket lines settle and net counts; reduced motion: final numbers; sound: soft coin, opt-in.
- **Information purchase** (level 1): noise band visibly narrows; reduced motion: static band; sound: none.

## Open questions

- Should a forecast ever earn a small reward, or is the score enough for learning?
- Is value of information useful to a beginner, or does it need a worked example first?
- Does a no-information control season teach more than a comparison chart?
- How should MAE/RMSE/bias be explained at 8th-grade level without becoming a statistics lesson?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Every bid/advice item shows source, freshness and a noisy/stale label.
- [ ] Forecast shows subject, date and value; score appears only after report closes.
- [ ] Plan sheet validates crop/acres/share, keeps revisions and explains coherence grade.
- [ ] Report-day steps are visible before a sale and tied to crop.
- [ ] Sale ticket itemizes fees and marks settled vs estimate.
- [ ] Season review separates information spend, accuracy and realized timing.
- [ ] Lots/variables/terms are pickers with human labels; no raw tool name or id (replace the "Next:" tool string at `info-desk.tsx:350-353`).
- [ ] Info/sale inputs are bounded, defaulted and show cost or net + cash after + estimate-labelled VOI before confirm.
- [ ] Forecast form defaults to current bid, bounds the date and refuses out-of-window dates with the range in words.
- [ ] A test names the rule that a forecast never moves the market.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on the sale dialog.

## Core dependencies (out of scope)

- Prices, seasonal factors, report-day steps, supply shocks and competitor effects are engine simulation.
- Advice bias/freshness, sensor/subscription noise multipliers and costs are engine/catalog rules.
- Forecast retention, deterministic close replay and calibration math are engine processes; forecasts never feed prices.
- Sale quotes, grade, moisture, fees, delivery penalties, standing and collections are engine settlement.
- Any value the engine does not publish (e.g. the future price) keeps an honest unavailable state.
