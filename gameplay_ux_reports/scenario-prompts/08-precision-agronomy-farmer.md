# Precision-agronomy / data-driven crop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/08-precision-agronomy-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Information desk is the strongest honesty surface in the dashboard: it groups sources, catalogues sensor and subscription plans, publishes dated consultations with confidence and a second opinion (`src/_astro/src/components/game/info-desk.tsx:29-40`, `src/_astro/src/components/game/info-desk.tsx:164-229`, `src/_astro/src/components/game/info-desk.tsx:313-327`), and renders strip trials as a real table with interval, confidence and replicates-needed columns (`src/_astro/src/components/game/info-desk.tsx:2122-2172`; `src/_astro/src/game/sensor-plan.ts:494-537`). Market signals publish an advice `errorBand`, accuracy, bias, expiry and conflict-of-interest plus forecast p10–p90 and resolution error (`src/_astro/src/components/game/market-depth.tsx:1027-1089`). Field cards publish sensor tiles and a zone layer whose quality explicitly "settles at the Night close" (`src/_astro/src/components/game/field-desk.tsx:965`, `src/_astro/src/game/view-model.ts:164-199`; `src/_astro/src/game/water-plan.ts:767`). What is missing is the *action* chain: no prescription/per-zone-rate dialog, no "no estimate yet" trial state (a missing interval reads `not published` or `open–open`), no stale-reading warning, no variable-rate/fertigation seat and no season reconciliation that refuses to claim ROI.

## What the prompt asks for

- See what you know: field/zone truth, sensor coverage, source age, trial confidence and the next enabling tool.
- Buy information deliberately with cost, owner hours, expiry and latency before purchase.
- Build ground truth: scout, composite/precision-grid soil tests, management zones.
- Turn readings into action: imagery → prescription → variable-rate irrigation/fertigation per zone.
- Target interventions with thresholds, resistance and re-entry in view.
- Run strip trials with two varieties, 2–6 replicates and 1–3 years, with honest confidence intervals.
- Reconcile information spend against harvest revenue and NAV without claiming ROI the engine cannot prove.
- Guided Farm: Precision desk with Knowledge/Zones/Imagery/Trials/Interventions tabs and a zone overlay on the farm board.
- Accessibility: keyboard path, word-plus-icon freshness, units, a zone-map table alternative, confidence intervals in words, 360 px and axe-clean apply-prescription dialog.
- Failure recovery for a wrong soil-test mode, stale reading, unripe trial, expired subscription, label/re-entry block and already-installed wildlife control.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Information sources with age / freshness | partial | partial | no | Info desk publishes sensor/subscription/advice/scouting/soil-test sources with confidence and age (`src/_astro/src/components/game/info-desk.tsx:29-40`, `src/_astro/src/components/game/info-desk.tsx:401-436`); no `fresh`/`stale` chip. |
| Sensor coverage on fields | yes | yes | no | `view-model` maps sensor rows onto fields (`src/_astro/src/game/view-model.ts:164-199`); `sensorConfidence` reads accuracy/bias/last-read (`src/_astro/src/game/water-plan.ts:837-893`). |
| Strip trials with interval + confidence | yes | yes | no | `stripTrial` and a table with interval/confidence/replicates columns (`src/_astro/src/game/sensor-plan.ts:494-537`, `src/_astro/src/components/game/info-desk.tsx:2122-2172`). |
| Explicit "no estimate yet" | no | no | no | A missing interval renders `not published` or `open–open` (`src/_astro/src/components/game/info-desk.tsx:2156-2166`), not a reason and next-year promise. |
| Subscription expiry / latency | partial | partial | no | `subscriptionPlans` and `subscriptionStatus` are projected (`src/_astro/src/components/game/info-desk.tsx:18-22`), with skill/error data; no expiry chip on every source card. |
| Consultation with second opinion | yes | yes | no | Dated replies with confidence and a second-opinion cleared flag (`src/_astro/src/components/game/info-desk.tsx:164-229`, `src/_astro/src/components/game/info-desk.tsx:313-327`). |
| Zones / zone quality | partial | partial | no | Field zone quality is published but `not settled yet` until Night (`src/_astro/src/components/game/field-desk.tsx:965`, `src/_astro/src/components/game/field-desk.tsx:1009`); `zoneFactors` per field (`src/_astro/src/game/water-plan.ts:767`). |
| Imagery order / reading | no | no | no | No imagery order status or reading is projected in the components; information tools are generic. |
| Prescription / per-zone rates | no | no | no | No variable-rate dialog exists; per-zone rates are not published in any desk. |
| Variable irrigation / fertigation | partial | partial | no | Water desk and zone factors exist (`src/_astro/src/components/game/water-desk.tsx`, `src/_astro/src/game/water-plan.ts:767`), but no per-zone rate seat. |
| Beneficial / wildlife interventions | yes | yes | no | Beneficial catalogue, planner and comparison (`src/_astro/src/components/game/pest-desk.tsx:165-168`, `src/_astro/src/components/game/pest-triage-wizard.tsx:135-170`). |
| Trial edits (varieties, replicates, years) | partial | partial | no | Tools exist generically; the table only reads published records (`src/_astro/src/components/game/info-desk.tsx:2122-2172`). |
| Season spend-vs-revenue reconciliation | partial | partial | no | `forecastSkill` and a NAV residual are computed (`src/_astro/src/components/game/info-desk.tsx:1175-1195`), but no category spend vs harvest revenue with "attribution not provable". |
| AI cockpit information age at call | no | no | partial | Decision trace has tool calls and rejections but no age-at-call field (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`). |

## Gaps

- **No "no estimate yet" state.** A 1-year trial with no interval shows `not published` or `open–open` (`src/_astro/src/components/game/info-desk.tsx:2156-2166`), which reads as a blank rather than a competence-preserving "no estimate yet — next year adds a replicate".
- **No prescription surface.** Nothing projects a reading's per-zone rate changes, so the core loop "reading → prescription → pass" cannot be played in the UI.
- **No staleness gate.** Market advice has an expiry and a `stale by N days` note (`src/_astro/src/components/game/market-depth.tsx:1053-1063`), but field sources and imagery have no equivalent warning in an apply dialog.
- **Zone quality is honest but inert.** The field card says quality is `not settled yet` (`src/_astro/src/components/game/field-desk.tsx:965`) but offers no per-zone action from that card.
- **No soil-test mode or depth picker.** `soil_test` is a generic tool; the "precision-grid required for zones" refusal cannot be shown before commit.
- **No ROI restraint.** The Info desk computes a NAV residual (`src/_astro/src/components/game/info-desk.tsx:1177-1195`), which risks reading as proof that information paid for itself; no reconciliation labels attribution unprovable.
- **No zone-map keyboard table alternative.** Zone quality is a card-level line (`src/_astro/src/components/game/field-desk.tsx:965`), not a keyboard-reachable table of zones and rates.
- **AI cockpit has no information age.** `DecisionTracePanel` cannot say how old a source was at call time (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Proposed UX

- **Precision desk** with Knowledge, Zones, Imagery, Trials and Interventions tabs, reusing the Information desk's tab shell and source cards (`src/_astro/src/components/game/info-desk.tsx:1223-1230`) rather than adding a separate browsing surface.
- **Knowledge panel**: one card per source — sensor, subscription, advice, scouting visit, soil test — with field, age (`soil test: 12 days old`), a `fresh`/`stale`/`expiring` word-plus-icon chip and the decision it enables. A stale card is visibly different and opens `order fresh imagery` in one click.
- **Zone map** on the field with a keyboard-reachable table alternative: select a zone → source test, interpolation, confidence note and current irrigation/fertilizer rates, respecting the Night-settle honesty (`src/_astro/src/components/game/field-desk.tsx:965`, `src/_astro/src/components/game/field-desk.tsx:1009`).
- **Imagery → prescription**: an order status list (ordered, in progress, ready) with the reading date, then an Apply dialog listing per-zone rate changes with the source age and a stale warning before commit; reuses the shared preview stage (`src/_astro/src/components/game/action-dialog.tsx:474-524`).
- **Trials**: keep the existing table (`src/_astro/src/components/game/info-desk.tsx:2127-2172`) but turn `not published` into an explicit `no estimate yet — 1 of 2 years, next year adds a replicate` row, and render the interval as a range in words (`likely 4–7 bu/ac better`) as well as a bar.
- **Interventions**: a threshold gauge with the recommended action, beneficial/spray/wildlife options separated, and label/re-entry checks before confirm (`src/_astro/src/components/game/pest-desk.tsx:165-168`).
- **Season reconciliation**: spend by category against harvest revenue and NAV, with `attribution not provable` where the engine cannot support a claim — no "information paid for itself" line.
- **AI cockpit strip**: `call soil_test · source age 12 d · confidence 0.7 · delta 3 zones · rejected code`, linked to trace rows.

## Data and server needs

- Publish a freshness state and age on every source card, and an expiry/latency on subscriptions; the market advice signal already models this shape (`src/_astro/src/components/game/market-depth.tsx:1045-1063`).
- Publish imagery order status, reading date and per-zone prescription rate changes so the Apply dialog does not invent them.
- Publish trial years elapsed and an explicit `no estimate yet` state with the reason; `stripTrial` currently returns optional interval fields (`src/_astro/src/game/sensor-plan.ts:494-537`).
- Publish the soil-test mode required for zone building, the allowed depth range and a default, so the refusal can be shown inline.
- Publish zone-level current rates and a table alternative for the map.
- Publish category information spend and harvest revenue, and label attribution as not provable when appropriate.
- Keep sensor noise, subscription latency, soil interpolation, imagery freshness, prescription settlement, pest factors and strip-trial statistics in the engine; the UI reads and labels them.
- Redaction/privacy: subscription terms and consultant advice are commercial/personal data; show the farm's own records and public accuracy/bias bands only.

## Accessibility

- Keyboard path: map → field → Precision desk → tab → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Freshness and risk carry icon plus word (`fresh`, `stale`, `expiring`), never colour alone; the trial table uses real `<th scope="row">` headers (`src/_astro/src/components/game/info-desk.tsx:2148-2168`).
- Units always — `ppm`, `%`, `bu/ac`, `$/ac`, `days` — with tabular figures (`src/_astro/src/components/game/info-desk.tsx:2156-2166`).
- Confidence intervals are stated in words and as a range, never a point; the zone map has a keyboard-reachable table alternative.
- Reduced motion removes map and contour transitions; numbers are final and the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- 8th-grade copy; `composite`, `precision grid`, `prescription` and `confidence interval` resolve on first use through handbook chips.
- At 360 px the zone map defaults to its list/table, source cards stack and the rate table scrolls inside itself; every target ≥44 px, names match visible labels (`Apply prescription`, not `var_rate_apply`), and axe is clean with the prescription dialog open.

## Player mental model and learnability

- **Prerequisites:** a test samples rather than measures everything; information has a date; zones are interpolations between points; a trial needs replicates and years before it means anything.
- **Likely misconception:** more data is always better and a sensor gives exact truth. Sensors and cards reduce noise but never publish hidden truth — each card must show its noise band and freshness (`src/_astro/src/game/water-plan.ts:837-893`, `src/_astro/src/components/game/market-depth.tsx:1039-1063`).
- **First success:** a soil test that creates the first management zone and the zone map appearing on the field.
- **Teaching order:** scout → soil test → zones → imagery → prescription → variable-rate irrigation → beneficial/wildlife control → strip trial.
- **Safe practice:** practice mode; prescriptions preview per-zone rates, trials preview cost/duration, and irrigation changes are reversible.

## Usability risks

- **Stale information drives a prescription** — prevention: freshness badge and an apply-dialog warning; recovery: order fresh imagery and re-apply.
- **A confidence interval read as a guarantee** — prevention: show interval, years elapsed and a plain sentence; recovery: the trial detail explains what narrows it.
- **A sensor assumed to remove all uncertainty** — prevention: noise reduction as a range and scouting kept on the checklist; recovery: pair with a field visit.
- **Trust risk — information spend shown as if it already paid for itself** — prevention: only settled spend and harvest revenue; recovery: the reconciliation says `attribution not provable`.
- **A trial with no estimate rendered as a zero-effect bar** — prevention: explicit `no estimate yet` state, never `0 ± 0`; recovery: the card says what the next year will add.
- **Disabled-option risk** — an unavailable trial variety stays listed, disabled with `no seed available`, and a stale reading's Apply button is enabled only behind an explicit `apply anyway (stale)` confirmation.

## Emotional experience and pacing

- **Before:** curiosity — the farm as a map the player is still learning to read.
- **During:** puzzle-solving satisfaction as reading becomes zone, zone becomes rate, rate becomes a better pass; decision surfaces stay level 1.
- **After:** evidence-based pride, or humility when the trial is inconclusive.
- **Peak and ending:** applying the first prescription drawn from the player's own imagery is the peak; the season reconciliation is the ending. Remove false certainty — an honest "we do not know yet" should feel like competence.

## Juice and feedback moments

- **Zone map resolves** (level 2): zones fade in from sample points with a soft contour; reduced motion: final zones at once; sound: none.
- **Prescription applied** (level 2): per-zone rate chips update together and the field card shows the new plan; reduced motion: static chips; sound: soft click, opt-in.
- **Trial year completes** (level 1): the interval bar narrows and text updates to the new estimate; reduced motion: text only; sound: none.
- **First reconciled harvest** (level 3): the reconciliation line settles against the sale net; reduced motion: final numbers; sound: coin settle, opt-in.

## Open questions

- How should the game show "no estimate yet" for a 1-year trial without making trials feel pointless — does naming the next-year payoff help?
- Do students read a confidence interval better as a bar, a bushel range or a plain sentence, and does the answer change at 360 px?
- Should sensors be a one-time purchase or a recurring subscription in the economy, and which teaches the cost of information better?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every information source shows its age and a freshness state.
- [ ] The no-management-zones refusal names the soil test and precision-grid mode.
- [ ] A prescription lists per-zone rate changes and the source reading date before it is applied.
- [ ] A strip trial shows varieties, replicates, years and an interval — or an explicit `no estimate yet` state.
- [ ] Sensor and subscription cards show cost, owner hours, expiry and latency.
- [ ] Beneficial/wildlife control shows a live effect and a label/re-entry rejection is non-destructive with a retry path.
- [ ] The season reconciliation shows spend and revenue without claiming ROI.
- [ ] No raw tool name, JSON or id appears on the Precision desk; pickers are labelled by crop, zone and date.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; a confidence interval is a range, never a point.
- [ ] The trial and prescription dialogs show cost, hours, duration, per-zone rates and source age before confirm, and end in a receipt.
- [ ] With the prescription dialog open: axe clean, zone map has a keyboard-reachable table alternative, 360 px no horizontal overflow.
- [ ] A test names the honesty rule: a 1-year trial shows `no estimate yet`, and a stale reading warns before a prescription is applied.

## Core dependencies (out of scope)

- Sensor noise, subscription latency, soil interpolation, zone building, imagery freshness and prescription settlement are engine models.
- Pest pressure, beneficial/wildlife factors and label/re-entry checks are engine rules.
- Strip-trial estimates and confidence intervals are engine statistics; the UI must render `no estimate yet` honestly.
- Whether information spending is profitable is unproven; the UX must not assert it.
