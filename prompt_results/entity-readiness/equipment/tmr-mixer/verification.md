# Verification — TMR mixer wagon audit

## Scope and procedure actually followed

- Read the full prompt `plan-prompt/equipment-11-tmr-mixer.md`.
- Read every non-test `lat.md/*.md` file (excluded `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Current map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used to establish status.
- Traced current `src/` first: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → tool handlers → engine helpers → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of every named helper in the prompt.
- `lat search` returned no results (no semantic index available); `lat locate`/direct reads were used instead.
- No source, test, catalog, config or `lat.md/` file was modified. No sibling folder under `entity-readiness/equipment/` was read or written.

## Evidence labels

| Label | Used for |
|---|---|
| **source-verified** | All stage claims, all findings, all `file:line` symbols. |
| **committed-artifact** | `docs/reference/scripted-year-baseline.json` figures cited in stage 12 (and the README prose that mirrors them). |
| **historical** | Prior-audit/remediation prose in `lat.md/` treated as context only, never as current status. |
| **runtime-probed** | **None.** |

## Explicitly not executed

- No `bun test`, no `bun run check`, no individual gate script, no `reference:year`/`reference:check`.
- No dispatcher probe of any kind (the prompt requires explicit operator authorization; none given). Runtime is **not re-probed**.
- No live model provider, no `farmbench run`, no CLI invocation.
- Therefore no claim of runtime success, no observed tool result, and no seed-specific profitability for this wagon persona.

## Persona framing (declared, not probed)

Seed `1`, ruleset `standard`, opening `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23`), horizon 365 days / 1460 ticks (`src/farmbench/core/calendar.ts:8-30`, `src/farmbench/season/manager.ts:8`). These are framing choices for the trace, **not** evidence of a run.

## Source checks that can be asserted

- **No duplicate tool registration**: `TOOL_REGISTRY` name index throws on duplicates (`src/farmbench/tools/registry.ts:431-441`); no tool named `construct`, and `mix_tmr` appears once (`src/farmbench/tools/registry/inputs.ts:480`, `src/farmbench/tools/registry.ts:492`).
- **No shadow provider entry**: placeholders are filtered by `providerVisibleTools` and excluded by `PLACEHOLDER_TOOL_NAMES` (`src/farmbench/tools/registry.ts:519-522,564-569`); none of the wagon tools is a placeholder.
- **Schema parity gap proven**: `mix_tmr` handler keys (`src/farmbench/tools/registry/inputs.ts:489-493`) are absent from its provider key list (`src/farmbench/tools/input-schema-fallbacks.json`), while dispatch validation is a broad open schema (`src/farmbench/tools/registry.ts:411-427`, `src/farmbench/runner/tool-validation.ts:54-70`).
- **No live consumer proven**: global search for `tmr_mixer` in `src/` yields only `src/farmbench/catalog/data/equipment.json:800`; the milk uplift instead reads `herd.fedTMRUntilDay` (`src/farmbench/engine/livestock-tick-helpers.ts:529-534`), written by `manage_livestock feed` (`src/farmbench/tools/livestock/registry-livestock.ts:596-602`).
- **Lease expiry write-only proven**: writers at `src/farmbench/tools/registry/machinery.ts:834-835`, sole declaration at `src/farmbench/engine/state/land-state.ts:41-42`, night pass ignores it (`src/farmbench/engine/finance/obligations-night.ts:335-374`).
- **No mixer calibration seam proven**: `CALIBRATION_KINDS` (`src/farmbench/engine/calibration.ts:35-40`) and `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts:77-87`).
- **Observation fuel-field mismatch proven**: `src/farmbench/engine/observe.ts:127-145` reads `fuelL`/`reserveL`; MachineState defines `fuelTankL` (`src/farmbench/engine/state/land-state.ts:56`).
- **Invariants/tick order present**: `runTick` validates after every tick (`src/farmbench/engine/tick.ts:96-124`); machinery is slot 8 of the canonical order (`tick.ts:29-47`).

## What source-only cannot prove

- A dispatcher call reaching a handler with a specific argument set (idempotency rollback, batch behaviour, phase-lock behaviour at runtime).
- The 365-day fixed-seed cash/NAV reconciliation for a wagon-owning persona.
- That any published profitability flag applies to this entity rather than the scripted driver.
- Whether a second season's wear/service history survives a live multi-year run (seams are present in source; live persistence was not exercised).

## Knowledge-graph validation

`lat check` was run post-task and reported **Check failed** with no detail returned. This audit changed no `lat.md/` file and no source file (hard constraint), and wrote only the documents in this folder, so the failure cannot originate from this audit. It is recorded here rather than repaired because modifying the graph is explicitly out of scope for this prompt.

## Bottom line recorded

Overall **Partially functional**; technical support **Partially functional**; economic result **Not verifiable**. Ranked findings TM-01 (Critical), TM-02–TM-05 (High), TM-06–TM-08 & TM-10 (Medium), TM-09 (Low).
