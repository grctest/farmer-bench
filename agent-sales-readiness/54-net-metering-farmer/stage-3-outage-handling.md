# Stage 3 — Outage handling

The prompt's suspected seam is that `reportGridOutage` and `advancePowerNight` "only gate or notify." **That suspicion is disproven by source.** `reportGridOutage` mutates grid state, `advancePowerNight` burns generator fuel every night and restores the grid after the bounded term, and both are driven by live dispatcher tools and the night automation system. Fuel has a real cash cost at purchase/refuel time. The defect is not that these are no-ops — it is that none of this ever produces a sale or credit (F-01). [[lat.md/land-water#Farm utilities]]

## What works

- `reportGridOutage` (`src/farmbench/engine/power-system.ts:60-88`) validates days (1..`MAX_OUTAGE_DAYS` = 30, `:31,67-69`) and returns a new state with `gridUp:false`, `outageDaysRemaining:days`, and a persisted `cause`. The dispatcher tool `report_grid_outage` (`operations.ts:686-711`) calls it and reports `powerAvailable` of the result — a genuine state mutation, not a notice.
- `advancePowerNight` (`power-system.ts:108-133`) decrements `outageDaysRemaining`, restores `gridUp` when it reaches zero, and burns load-based fuel via `generatorBurnForNight` (`:95-101`, 1 L floor, `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05` at `:21`). It is called every night by the automation system at `src/farmbench/engine/automation.ts:281`, after all power-gated rule evaluation.
- Cash consequence exists at the fuel boundary: `buy_automation` posts generator capital via `buyAutomationAsset` (`automation-assets.ts:245-273`, calling `installGenerator` at `:267`), and `refuel_generator` (`infrastructure.ts:442-510`) posts a `fuel_expense`/`cash` ledger entry and recomputes `finance.cashCents` (`:487-507`).
- Storm-driven outages enter from `reportStormGridOutage` (`power-system.ts:161-171`) called by the event system at `events.ts:505`, plus a background roll at `events.ts:580`; `stormOutageDays` (`:145-154`) is bounded to 1–30 days. All are live callers. [[lat.md/events-markets#Events]]

## What is broken or missing for an AI agent

- Nightly fuel burn is a **resource decrement of already-purchased fuel**, not a per-night cash posting (`advancePowerNight` only lowers `generatorFuelL`, `power-system.ts:124-127`). Its economic effect is therefore real but only realised when the agent pays to refuel; an agent that never refuels simply loses power.
- Outage reporting mutates state but never opens a revenue/credit path: there is no "sell to grid during/after outage" settlement (F-01). The agent's outage actions can reduce cost or automation loss, never create a receivable.
- `reportStormGridOutage`/`stormOutageDays` are engine/event callers only; there is no agent tool to deliberately trigger a storm outage for testing, which limits observability of the causal `cause` field.

## How to fix

- If desired, post a small nightly `fuel_expense`/`cash` ledger entry from `advancePowerNight` via the same memo pattern as `refuel_generator` so the burn is visible in cash, not only in fuel level.
- Route outage recovery into any new export-credit system (F-01) so an agent can earn after `gridUp` is restored, with cause-aware terms.
- Add a read-only scenario/test tool to report a storm outage with a chosen cause, so `PowerState.cause` and the `power:outage` alert can be exercised through the public surface.

## Evidence

Source-verified: `power-system.ts:21,31,60-88,95-101,108-133,145-171`; `automation.ts:281`; `operations.ts:686-711`; `automation-assets.ts:245-273`; `infrastructure.ts:442-510`; `events.ts:505,580`. Unit coverage: `w8-environmental-readiness.test.ts:186-202`, `costed-automation.test.ts:121`, `labour-compliance-safety.test.ts:43-54`. Caller traces confirm real mutation (contra the prompt's suspected no-op seam). Probe: single seed-1 scripted run (see README) exercised settlement but no power tool; no live model provider used.
