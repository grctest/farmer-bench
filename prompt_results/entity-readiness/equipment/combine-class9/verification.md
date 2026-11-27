# Verification record — combine (class 9) audit

## What was verified

- **Design-contract read:** all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. Current status taken from `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; `plans/` and `deferred/` were not used for status.
- **Source-first derivation:** findings were formed from current `src/farmbench/**` before any prior-audit consultation; no prior audit folder was read to establish status.
- **Plumbing chain traced:** `TOOL_REGISTRY` (`tools/registry.ts:380-429`), uniqueness (`:432-441`), `providerVisibleTools`/`exportToolSchemas` (`:520-522`, `:586-620`), `availableToolsForState` (`:498-517`), `validateToolArgs` (`runner/tool-validation.ts:39-71`), `normalizeToolArgKeys` (`tools/registry-types.ts:276`), `invokeTool`/idempotency (`runner/dispatcher.ts:774-867`), handler → engine → scheduler/Night → observation → ledger/scoring → invariants (per-stage docs).
- **Named symbols checked:** every symbol listed in prompt §4 was located in current source and its callers searched (`grep` across `src/farmbench`, excluding concurrent-agent temp files `*.tmp`, `*.probe`, `*.new`).
- **Gate coverage:** all 7 gates assessed for each of the 12 stages; stage verdicts are in `README.md`.

## What was NOT verified

- **No runtime probe.** No dispatcher `invokeTool` call, no `bun test`, no full `check` chain, no live provider. Every claim is `source-verified` or `committed-artifact`/`historical` where noted; **no `runtime-probed` success is claimed**.
- **No entity-specific economic measurement.** No fixed-seed 365-day run was executed for the class-9 combine; the published scripted-year reference is `historical`/`committed-artifact` and applies to the scripted driver overall, not to this entity. Economic result is therefore **Not verifiable** from source alone.
- **Prior audits not consulted for status.** Sibling folders under `entity-readiness/equipment/` were not read or modified.
- **No files outside the deliverable directory were modified.** No source, tests, catalog, config or `lat.md/` change was made. Because `lat.md/` was intentionally left untouched per the prompt's hard constraint, the AGENTS.md post-task `lat.md` update was deliberately skipped; `lat check` was not required for a documentation-only deliverable and the full check chain was explicitly prohibited by the prompt.

## Cross-check highlights

| Check | Result |
|---|---|
| `combine_class9` catalog uniqueness and fields | `catalog/data/equipment.json:221-246`; loader rejects duplicate IDs (`catalog/equipment.ts:170-177`) |
| Starting fleet omits `combine_class9` | `catalog/data/equipment.json:881-942` (only `combine_class7` at `:901`) |
| 35-day lead not bypassable by caller | catalog value wins in `engine/machinery.ts:348-365`; `machineDelivered` gate at `:390-398` |
| Used mint 58 / 2000 h | `tools/registry/machinery.ts:434-436` |
| Single cash/NAV posting per acquisition/sale/repair | `engine/effects.ts:104` + `cashAlreadyPosted` at `tools/registry/machinery.ts:481-483`, `:608-610`; `machinery-repair.ts:236-262` |
| Integer bushels/cents, no caller prices | `engine/harvest.ts:434-459`; fuel/auction quotes catalog/state-derived |
| Phase/horizon boundaries | `M/A/E` on mutation tools, `*` on status; 1460 ticks/year (`lat.md/agent-readiness.md:113`) |
| Persistence across tick/year | year-indexed seams (`layUpYearIndex`, `lastColdExposureYearIndex`, `calibrationDays` ordinals), `assertStateInvariants` at `engine/state/invariants.ts:89` |
| Unwired helpers detected | `machineServiceOverdue`, `MACHINE_SERVICE_DISTANCE_KM` (CC9-004); `machine.combineSettings` writer absent (CC9-007); `combineLossFromSettings` vs `applyCombineLoss` divergence (CC9-001) |

## Bottom line

Technical support is **Partially functional**: the acquisition → wear/fuel/breakdown → repair/lay-up → sale/auction → NAV chain is source-wired and consistent, but the settings/calibration loss stage is dead on public paths and the 420 bu tank/unload loop does not exist. Economic viability is **Not verifiable** without an authorized fixed-seed run; the 35-day lead and 45 L/h burn are real source-level cost drivers that would materially affect any such result.
