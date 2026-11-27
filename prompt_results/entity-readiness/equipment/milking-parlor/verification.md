# Verification — Milking parlor audit

## Scope and procedure actually followed

- Read the full prompt `plan-prompt/equipment-12-milking-parlor.md`.
- Read every non-test `lat.md/*.md` file (excluded `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Current map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used to establish status.
- Traced current `src/` first: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handlers → engine helpers → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of every named helper in the prompt. Prior audits were not consulted for status.
- `lat search` returned no results (no semantic index); direct reads were used. Lat design docs were treated as **historical** intent, never as proof of current behavior.
- No source, test, catalog, config or `lat.md/` file was modified. No sibling folder under `entity-readiness/equipment/` was read for status or written.

## Evidence labels

| Label | Used for |
|---|---|
| **source-verified** | All stage claims, all findings, all `file:line` symbols. |
| **committed-artifact** | `README.md:3` / `lat.md/validity-evidence.md:11` published scripted-year figures cited in stage 12. |
| **historical** | Lat remediation/proposal prose treated as intent only. |
| **runtime-probed** | **None.** |

## Explicitly not executed

- No `bun test`, no `bun run check`, no individual gate script, no `reference:year`/`reference:check`.
- No dispatcher probe of any kind (the prompt requires explicit operator authorization; none was given). Runtime is **not re-probed**.
- No live model provider, no `farmbench run`, no CLI invocation. Therefore no claim of runtime success, no observed tool result and no seed-specific profitability for this parlor persona.

## Persona framing (declared, not probed)

Seed `1`, ruleset `standard`, opening `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23`), horizon 365 days / 1460 ticks (`src/farmbench/core/calendar.ts:12,30`; `src/farmbench/season/manager.ts:8`). These are framing choices for the trace, **not** evidence of a run.

## Source checks that can be asserted

- **Catalog identity/uniqueness proven**: one `milking_parlor` row (`equipment.json:826-852`); parser rejects duplicate ids (`equipment.ts:164-177`); not in `starting_fleet`, so acquisition is required.
- **No duplicate/shadow tool registration proven**: `TOOL_REGISTRY` throws on duplicate names (`tools/registry.ts:431-441`); `providerVisibleTools`/`PLACEHOLDER_TOOL_NAMES` hide placeholders (`registry.ts:519-522,564-569`); none of the parlor tools is a placeholder.
- **Schema parity gap proven**: `timesPerDay` appears only in the broad dispatch key set (`registry.ts:221-240`), not in the exported `manage_livestock` provider key list (`tools/input-schema-fallbacks.json`; `input-schema-fallbacks.ts:574-590`); providers project `exportToolSchemas()` (`providers/prompt.ts:732-751`).
- **No work-order path proven**: `construct` is enumerated in work-order/equipment operation lists (`work-orders.ts:32`, `equipment.ts:28`) with no creating tool or completion handler; the only milking gate is the delivered-parlor boolean (`registry-livestock.ts:723-743`).
- **No wear path proven**: `applyMachineWear` callers are work-order-bound (`machinery-system.ts:159-166,232,249`; `scheduler/index.ts:1597`); collect touches only herd/lot/ledger state (`registry-livestock.ts:916-968`).
- **Machine helpers live but irrelevant to milking proven**: condition→rate and grounding exist (`machinery.ts:214-221,331-332,401-403`) but their live callers are scheduler work orders and capacity (`scheduler/index.ts:600`; `scheduler/capacity.ts:65,91`).
- **Cold seam unreachable proven**: `fuel_capacity_l: null` on the parlor row (`equipment.json:851`); cold-start/exposure branches require `fuelTankL !== undefined` (`machinery-system.ts:182-185,1086-1088`).
- **No calibration seam proven**: `CALIBRATION_KINDS`/intervals cover only planter, sprayer, combine, tyres (`calibration.ts:35-40,55-63`); `applyCalibrationConsequences` has no parlor branch (`machinery-system.ts:620-715`).
- **Lease non-return proven**: expiry fields written but never read (`tools/registry/machinery.ts:834-835`; `obligations-night.ts:335-383`); `leased: true` only in return data (`tools/registry/machinery.ts:821`), leaving the auction guard dead (`machinery-auction.ts:44-50`).
- **Milk sale chain and no double count proven**: collect credits `livestock_sales` at book value (`registry-livestock.ts:917-929`); sale credits only the margin over book (`registry-livestock-sales.ts:911-937`).
- **Invariants/tick order present**: `runTick` validates after every tick (`engine/tick.ts:80-103`); machinery is slot 9 of the canonical order (`tick.ts:26-43`).

## What source-only cannot prove

- A dispatcher call reaching any parlor handler with a specific argument set (idempotency replay, batch rollback, phase-lock behavior at runtime).
- The fixed-seed 365-day cash/NAV reconciliation for a parlor-owning persona, or a second-year replay of condition/mastitis/withdrawal.
- That any published profitability flag applies to this entity rather than the generic scripted driver.
- Whether a condition-sensitive milking path would be profitable at any seed once MP-01/MP-04 are fixed.

## Knowledge-graph validation

`lat check` was run post-task and reported **Check failed** with no detail returned. This audit changed no `lat.md/` file and no source file (hard constraint) and wrote only the documents in this folder, so the failure cannot originate from this audit's content. It is recorded here rather than repaired because modifying the graph is explicitly out of scope for this prompt.

## Bottom line recorded

Overall **Partially functional**; technical support **Partially functional**; economic result **Not verifiable**. Ranked findings MP-01/MP-02 (Critical), MP-03–MP-06 (High), MP-07–MP-10 & MP-12 (Medium), MP-11 (Low).
