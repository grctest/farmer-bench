# Stage 2 — Power availability

`powerAvailable` is the persona's "is power on?" check. It is a **real gate, not a notice-only status**: it gates automation rules, security cameras, herd work, energy-field effects, and the power-status read. Two limits narrow it: it is off by default (the additive seam returns `true` when absent), and it gates automation/optional systems but **not** manual power-consuming work orders such as irrigation, which still pump and bill electricity with the grid reported down. [[lat.md/land-water#Farm utilities]]

## What works

- `powerAvailable` (`src/farmbench/engine/power-system.ts:52-57`) returns `true` when no `power` seam exists or `gridUp`, otherwise delegates to `generatorUsable` (`:33-49`), which requires an auto-transfer generator with fuel and a serviced generator asset.
- Live production callers (Grep-verified) gate real behaviour:
  - `src/farmbench/engine/automation.ts:124,212,258` skip automation rules/assets when power is unavailable; irrigation automation additionally writes an `IRRIGATION_POWER_UNAVAILABLE` notice with a concrete enabling message (`:131-149`).
  - `src/farmbench/engine/automation-assets.ts:312` (`installedSecurityCameras`), `src/farmbench/engine/farm-security.ts:363` (power-required controls), `src/farmbench/engine/herd-work.ts:334`, `src/farmbench/engine/diversified-enterprises.ts:680` (energy/convert gate).
  - `src/farmbench/tools/registry/operations.ts:705,726` surface availability in `report_grid_outage` and `get_power_status` results.
- Tests confirm the gate semantics (`tests/unit/engine/labour-compliance-safety.test.ts:43-54`, `tests/unit/engine/v3-crossfile-impl.test.ts:373-409`).

## What is broken or missing for an AI agent

- **Off by default (F-03).** With no seam, `power-system.ts:54` returns `true`, so a naive agent that never calls `report_grid_outage` sees an unconstrained farm; the gate only materialises after an opt-in outage or generator install.
- **Manual work bypasses the gate.** `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:850-1066`) never calls `powerAvailable`; a manually activated `irrigate_field` work order pumps and debits electricity even while `gridUp === false`. Only *automation* irrigation is blocked (`automation.ts:124`). The agent cannot use outage state to avoid real energy cost.
- No gate produces any sale/credit consequence — power availability affects cost and automation only, never a receivable.

## How to fix

- Decide and document whether manual `irrigate_field` / other power-consuming work orders must be blocked or priced-higher during an outage; if so, check `powerAvailable(state)` in `createIrrigateWorkOrder` (`registry-work-orders.ts:1201`) or `applyIrrigateCompletion` and return a domain rejection naming `get_power_status`/`refuel_generator`.
- Seed a default `power` seam in the standard ruleset (or publish a clear read-only notice) so the gate is observable in a baseline run, preserving the additive contract for hashes.
- Wire any exported-power logic (F-01) through the same availability gate so export credit cannot accrue during a grid outage.

## Evidence

Source-verified caller chain: `power-system.ts:52-57,33-49` ← `automation.ts:124,212,258,281`; `automation-assets.ts:312`; `farm-security.ts:363`; `herd-work.ts:334`; `diversified-enterprises.ts:680`; `operations.ts:705,726`. Manual bypass verified by `water-rights.ts:850-1066` (no power check). Tests: `labour-compliance-safety.test.ts:43-54`, `v3-crossfile-impl.test.ts:373-409`. See [[lat.md/land-water#Farm utilities]]. Probe unavailable at the tool-call level here; no live model provider used.
