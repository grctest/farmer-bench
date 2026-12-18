# Metered-export outage lien - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/104-metered-export-outage-lien-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Power panel reads a typed observation seam and honestly reports grid state, outage cause and days remaining, generator kW/fuel, automation load, reserve hours, transfer-switch state, paused automation and a labelled refuel/report-outage verb (`src/_astro/src/components/game/power-panel.tsx:130-286`, `src/_astro/src/game/power-plan.ts:67-88,119-149`). Its honesty is exemplary: absent fields say "Not published" and the reserve gauge is explicitly `estimate` (`:216-241`). The Finance desk publishes pledged lots with value, receipt, payoff readiness and lien state (`src/_astro/src/components/game/finance-desk.tsx:281-344`). What is missing is the *settlement* story: there is no export meter with engine-measured kWh, no critical-load list with shed actions, no lien chip on the export asset, no paydown/release flow tied to settlement, and no single-settlement receipt. Power lives inside the Equipment desk (`equipment-desk.tsx:2649`), not on its own farmstead Power desk.

## What the prompt asks for

- Read surplus kWh exactly as the engine measures them, with no editable price or quantity.
- Prepare for an outage: generator kW, fuel hours, transfer switch and which critical loads depend on it.
- Keep pumps, ventilation, milking and cold storage alive on an outage night.
- Understand the lien: which asset is pledged, to which loan and exactly what releases it.
- Settle export exactly once, posting cash after the outage.
- Value the pledged asset once in ordinary NAV and once in the forced-liquidation basis, never twice.
- A Power desk with grid status header, export meter, outage incident card, critical-load list, generator card, lien chip and settlement receipt; suggestion cards before a forecast outage; journal and inbox lines.
- Refuel/shed/payoff preview names fuel cost, hours gained, load covered and revenue at stake; settlement button names "Settle 1,240 kWh at $0.11 — net $136.40" or is disabled with the lien reason on its face.
- Full keyboard path, no colour-only state, units (kW/kWh/hours/litres/$), text countdown, reduced motion, glossary for lien/surplus/critical load/forced liquidation.
- 360 px single-column, 44 px targets, axe-clean, one settlement per meter period.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Power panel with grid/outage header | yes | n/a | no | `power-panel.tsx:163-178` grid up/DOWN with cause and `outageDaysRemaining`; mounted at `equipment-desk.tsx:2649` |
| Export meter (engine-measured kWh, read-only) | no | no | no | No meter component in `power-panel.tsx`; `power-plan.ts:67-88` seam has fuel/load/reserve but no kWh or price |
| Generator kW, fuel litres, reserve hours, transfer switch | yes | partial | no | `power-panel.tsx:179-202` labelled facts; `:194-201` transfer switch installed/none; `:203-210` over-load warning |
| Critical-load list with coverage and shed action | partial | partial | no | `power-panel.tsx:242-261` "Automation paused by power" with kW badges; no per-load "what stops if shed" or Shed button |
| Outage incident card with cause, duration, next enabling action | partial | partial | no | `power-panel.tsx:163-178` cause + days; alerts `:455-477` with severity and message; no dedicated incident card with "next enabling action" |
| Refuel preview (litres, cost, hours gained) | partial | partial | no | `power-panel.tsx:262-283` "Refuel generator" button opens generic action; no cost/hours preview, no bound to tank/cash |
| Lien chip on export asset and release conditions | partial | partial | no | `finance-desk.tsx:314-344` pledged lots with value/receipt/payoff/lien state; no chip on a power asset, no loan id/asset identity coupling |
| Settlement button with lien reason on face; settles once | no | no | no | No `settle_export` verb surfaced in `power-panel.tsx`; generic `action-dialog.tsx:115,492` receipt cannot show meter start/end |
| Separate estimate vs settled export figure | no | partial | no | `power-panel.tsx:374-380` fuel reserve is `MetricGauge` estimate; no export projection vs receipt distinction |
| NAV and forced-liquidation basis shown once each | partial | partial | no | `finance-desk.tsx:830-876` NAV/collateral; no dual-basis asset card in the power or finance desk |
| Suggestion cards before a forecast outage | partial | n/a | no | `suggestions.ts:417-435` generic alert card; `:436-446` deadline card; no outage-prep suggestion |
| Empty state teaching solar/wind + interconnection | partial | n/a | no | `power-panel.tsx:339-343` "No power, fuel, generator, backup or outage records reported"; not asset-specific |
| Glossary for lien/surplus/critical load/forced liquidation | partial | no | no | `glossary.ts:456` lien, `:532` transfer-switch, `:525` standby; no surplus/critical-load/forced-liquidation entry |
| Keyboard path and focus trap in refuel dialog | yes | n/a | n/a | `use-focus-trap.ts:7-58`, `action-dialog.tsx:312-313,264`; power panel itself has no dialog |

## Gaps

- `src/_astro/src/game/power-plan.ts:67-88` — `PowerSeamReadout` has no export meter, kWh, rate, settlement date or lien fields; the export half of the persona has no data contract.
- `src/_astro/src/components/game/power-panel.tsx:130-286` — `PowerSeamBlock` renders automation paused by power (`:242-261`) but not a critical-load list with coverage, "what stops if shed", or a Shed action.
- `src/_astro/src/components/game/power-panel.tsx:262-283` — Refuel and Report outage open generic actions with no liters×price, hours gained or cash-before→after preview, and no bound to tank or cash on hand.
- `src/_astro/src/game/power-plan.ts:119-149` — the seam is built defensively from observation keys; absent values become "Not published", which is good, but no export/lien keys are read at all.
- `src/_astro/src/components/game/finance-desk.tsx:281-344` — lien state is shown for pledged lots only; there is no way to see that the *export asset* is pledged, which loan holds it or what releases it in the Power panel.
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — no metered-settlement receipt with meter start/end, surplus kWh, rate, gross, fee, net and meter reset; nothing enforces "one settlement per meter period" in the UI.
- `src/_astro/src/game/suggestions.ts:103-459` — no "storm forecast — refuel before night" card; `power-panel.tsx:64-91` `riskLine` produces text but only inside the panel.
- `src/_astro/src/game/glossary.ts` — missing surplus, critical load and forced liquidation; `lien` at `:456` and `transfer-switch` at `:532` exist.
- `src/_astro/src/components/game/farm-board.tsx:480-585` — no Power desk tile; the panel is reached through Equipment, so the prompt's "Power desk on the farmstead map" is not supported.
- `src/_elysia/app/src/protocol.ts:2735-2839` — no typed power/export-settlement slice; `desks.infrastructure` exists but carries machine records, not meter periods.

## Proposed UX

- **Power desk tile + panel:** add a farmstead tile with grid state, reserve hours and a lien chip (icon + word "Pledged"), clicking through to the existing Power panel inside Equipment. Do not build a second desk.
- **Header:** keep the grid state line (`power-panel.tsx:163-178`) and add "Outage — day 2 of 4 · about 18 hours of reserve" as text plus a `MetricGauge` marked estimate (`:226-241`).
- **Export meter (new card):** surplus kWh as an engine-published number, settled rate, last settlement date and the explicit note "metered by the engine — you cannot set the price". No price or quantity input anywhere.
- **Critical-load list (new card):** one row per load with kW, covered/uncovered, "what stops if shed" and a Shed button that opens a dialog stating the consequence first, sorted by consequence. Reuse the `Badge` + `STATUS_LABEL` pattern from `sale-gate-banner.tsx:23-38`.
- **Generator card:** keep the existing facts (`power-panel.tsx:179-202`), add a Refuel dialog with litres bounded by tank and cash, defaulting to "12 hours at current load", showing litres × price, hours gained and cash before→after. Wire the existing button at `:264-271`.
- **Lien card:** asset name, loan (labelled "Loan L-12 — solar site"), principal, release conditions and a Pay down action. The settlement button reads "Blocked by lien L-12 — pay off or release" and links to the card, never a dead disabled button.
- **Settlement receipt:** meter start/end, surplus kWh, rate, gross, fee, net and meter reset in the in-dialog receipt (`action-dialog.tsx:115,492`) with a "View the journal entry" link. It is the only settled number on the desk; any outage-time projection is labelled estimate.
- **NAV basis card:** ordinary value and forced-liquidation value for the same asset, each shown once, with a note explaining that they are two bases of one asset.
- **Plan queue:** stage "refuel → transfer → shed non-critical → settle export → pay loan → release lien" in `PlanTray` (`plan-tray.tsx:15-125`).
- **Empty state:** "No export asset yet. A solar or wind site and an interconnection are needed before the meter can run."
- **Suggestions + glossary:** add an outage-prep card in `suggestions.ts`; add surplus, critical load and forced-liquidation entries in `glossary.ts`.

## Data and server needs

- Add a typed power/export slice to `DeskViews` (`protocol.ts:2735-2839`): grid state, outage days/cause, generator kW/fuel/capacity, reserve hours, transfer state, critical loads with coverage and shed consequences.
- Publish meter periods: period id, start/end day, engine-measured surplus kWh, settled rate, gross, fee, net, settlement date and a "settled once" marker. No editable price or quantity.
- Publish the lien link: asset id, loan id, principal, release conditions, and payoff/release verbs; keep the forced-liquidation basis as a separate field on the same asset, never a second asset.
- Project refuel bounds (tank capacity, cash on hand) and the default "12 hours at current load" into the action schema so the UI can clamp honestly.
- Apply `redactSeeds` (`observation.ts:269-278,5474`); kWh, kW, litres, cents and days survive, seeds do not.
- No new desk is required — the Power panel, Finance desk and shared action dialog are enough once the data is projected.

## Accessibility

- Keyboard path: map → Power tile → panel → outage card → generator → Refuel → Confirm; focus trapped and restored by `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- No colour-only state: grid, outage, covered load and lien each get icon and word; `RiskBadge` (`power-panel.tsx:166,365,466`) currently carries level only, so pair it with text.
- Units everywhere with tabular figures: kW, kWh, hours, litres, dollars; the fact list at `power-panel.ts:179-202` already uses `tabular-nums`.
- Outage countdown reads as text ("2 days remaining, about 18 hours of reserve"); the existing days line at `:173-177` is the base.
- Reduced motion removes the gauge drain; the reserve number is final (`juice.ts:4-16`, `:18-33`).
- 360 px: header, critical-load list and settlement receipt are single column; refuel stepper and shed controls ≥44 px.
- Axe-clean with the Power desk and refuel dialog open; meter reading and reserve hours have accessible names including units; lien chip is icon + word.
- 8th-grade copy; glossary entries for lien, surplus, critical load and forced liquidation before first use.

## Player mental model and learnability

- **Prerequisites:** machines need power; a backup needs fuel; an export meter measures surplus rather than accepting a requested price.
- **Likely misconception:** an outage only stops lights, or the export meter pays whatever the player asks. The critical-load list and the read-only meter correct both — today only "Automation paused by power" (`power-panel.tsx:242-261`) hints at the first.
- **First success:** carrying the critical load through one outage night — the reserve gauge and paused-automation list already provide feedback.
- **Teaching order:** read header → refuel → survive a short outage → settle export → meet the lien → release it.
- **Safe practice:** practice mode with a simulated outage and short meter period; refuels are reversible only by fuel already burned, which the preview states.

## Usability risks

- **Meter assumed to accept a price** - prevention: read-only meter with fixed settled rate and no price field; recovery: receipt explains the rate basis.
- **Lien block reads as a bug** - prevention: settlement button says "blocked by lien L-12" and links to release; recovery: lien card names the payoff action (`finance-desk.tsx:331-341` is the existing Pay off pattern).
- **Reserve assumed infinite** - prevention: reserve hours at current load always visible with low-fuel state (`power-panel.tsx:190-193,374-380`); recovery: refuel or shed one click away.
- **Trust risk — outage-time export estimate remembered as cash** - prevention: estimate tagged and the receipt is the only settled number; recovery: journal compares estimate and settlement.
- **Settlement disabled with no visible reason** - prevention: "Blocked by lien L-12 — pay off or release" on the button face; recovery: lien card keeps the release path after the dialog closes.
- **Two NAV bases read as two assets** - prevention: one asset card with two labelled bases and a note; recovery: expansion ledger shows the single asset accounted once.
- **Stale outage notice** - prevention: refresh action on the incident card; recovery: the journal explains which notice was superseded.

## Emotional experience and pacing

- **Before:** quiet confidence in a system you have checked.
- **During:** controlled alertness as the grid drops and the reserve drains — `riskLine` (`power-panel.tsx:64-91`) supplies the tone text today.
- **After:** relief when the load holds; urgency when it does not.
- **Peak and ending:** outage ending with the meter settling (juice 3, rare and player-caused); lien released and asset fully yours is the ending (juice 0).
- **Feeling to remove:** panic. Every number has a cause and an action.

## Juice and feedback moments

- **Grid drops** (level 2): header turns to outage with cause and expected days; reduced motion: static header; sound: one low tone, opt-in.
- **Transfer switch engages** (level 2): critical-load rows turn covered one by one; reduced motion: rows change at once; sound: single relay click, opt-in.
- **Settlement posts** (level 3): meter rows settle and net cash counts to final; reduced motion: final receipt; sound: soft meter stop, opt-in.
- **Lien releases** (level 3): chip leaves the asset and the loan line reads zero; reduced motion: static final state; sound: quiet completion, opt-in.
- Decision surfaces (refuel, shed, payoff Review) stay at level 1 (`juice.ts:11-15`).

## Open questions

- Should outages be random, seasonal or forecast-driven, and how much warning is fair?
- How much electrical detail is teachable before the Power panel becomes a wiring diagram? It currently explains generator vs transfer switch at `:211-215`.
- Should the lien be avoidable at all, or is it the central lesson of this persona?
- The current seam publishes automation load but not named critical loads; which loads deserve a row (pumps, ventilation, milking, cold storage) remains a design question.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Export meter shows engine-measured kWh and offers no price or quantity input.
- [ ] Outage card shows cause, expected days, covered load and next enabling action.
- [ ] A pledged export asset blocks settlement and names the release path.
- [ ] Generator reserve hours and critical-load coverage are visible before an outage night.
- [ ] One settlement posts per meter period and the receipt is inspectable.
- [ ] Pledged asset valued once in each NAV basis, with no double count.
- [ ] Any value the engine does not publish shows "unavailable", never a guess.
- [ ] No tool name, JSON or meter id on a player surface; lien reads "Loan L-12 on the solar site".
- [ ] Every number bounded and unit-labelled: litres within tank and cash, kW, kWh, hours, dollars; 12-hour reserve default, no editable price.
- [ ] Deal visible before commitment; settlement ends in an in-dialog receipt (`action-dialog.tsx:115,492`).
- [ ] 360 px no horizontal overflow and axe clean; a test names the lien block and the single settlement.

## Core dependencies (out of scope)

- Power generation, load, fuel burn and outage events are engine rules; the UI displays state and never recomputes it (`power-plan.ts:119-149`).
- Metered export quantity, rate and settlement are engine authority; the UI shows the receipt.
- Lien guard, payoff and release are engine/finance authority; the UI explains the block and release path.
- NAV, forced-liquidation haircuts and asset valuation are engine authority; the UI shows both bases.
- The current observation publishes no export meter or lien-on-export fields (`power-plan.ts:67-88`); a meter-period receipt requires a server projection before the UX can be built.
