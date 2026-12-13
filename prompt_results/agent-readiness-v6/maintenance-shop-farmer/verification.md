# Verification - maintenance-shop farmer

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `42` (recorded setup; no run executed in this batch) |
| Ruleset | `realism_v1` (with `standard` read for parity) |
| Opening scenario | "standard diversified farm" via `buildStartingState` (`src/farmbench/engine/scenario.ts`) |
| Horizon | 365 days |
| Date of audit | 2026-12-13 |

## Evidence classes used

- **source-verified** - read from current source at the cited symbol (all findings).
- **committed-artifact** - dated repo artifacts (e.g. `docs/reference/tools/machinery-22.json`) consulted only as historical context; it shows a broad `manage_shop` schema that current source no longer exports.
- **runtime-probed** - none. No fixed-seed dispatcher probe was authorized in this batch, so no runtime behavior is claimed.
- **historical** - prior reports under this folder (MSH-01..03, MSH-12) consulted after the source pass, used only for ID preservation.

## Source map read

- Registry/dispatch: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY:787`, alias/canonicalization `276-283`, fallback schema `390-420`, `availableToolsForState:955`, `providerVisibleTools:986`, `exportToolSchemas:1052`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:303`, `handlerArgSurfaceFor:699`, `fallbackArgKeysFor:1411`), `src/farmbench/tools/registry-types.ts` (`TOOL_ARG_ALIASES:274`, `normalizeToolArgKeys:358`), `src/farmbench/runner/tool-validation.ts` (`validateToolArgs:286`), `src/farmbench/runner/dispatcher.ts` (`invokeTool:924`, `invokeToolCore:1008`).
- Shop: `src/farmbench/engine/shop.ts` (all exported symbols) and `src/farmbench/tools/registry/shop.ts`.
- Machinery: `src/farmbench/engine/machinery.ts` (`applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `repairMachine`, `withRecomputedResale`, `repairDowntimeDays`, `repairQuoteCents`, `dealerRepairQuoteCents`, `machineRepairQuote`, `machineMaintenanceCostCents`, `machineSaleQuoteCents`, `applyMachineFireDamage`), `src/farmbench/engine/machinery-system.ts` (`createMachinerySystem`, wear/breakdown pass, `completeReadyRepairs`, `settlePivotFireExposure`, `runScheduledMaintenance`), `src/farmbench/tools/registry/machinery.ts` (`schedule_maintenance`, `get_machinery_status`), `src/farmbench/tools/registry/machinery-repair.ts`.
- Settlement/scoring/invariants: `src/farmbench/engine/scoring.ts:814-817`, `src/farmbench/engine/state/invariants-extra.ts:1188-1209`, `src/farmbench/engine/observe-views.ts:4430`, `src/farmbench/engine/observe-alerts.ts:3800-3857,3945-3990`.
- Docs: `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance*.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `lat.md/remediation-state.md` and `lat.md/code-quality-improvements.md` do not exist in this checkout; `lat search` returned no results (semantic search unavailable), so direct reads and `grep` were used.

## Verified (source)

- Single registration of `manage_shop`, phase `M/A/E`, no prerequisite, provider-visible.
- Provider schema for `manage_shop` is the narrowed fallback (`action`, `part_id`, `job_id`, `dry_run`); `quantity`, `machine_id` and `hours` are absent from `inputSchema` but accepted by `validationInputSchema`.
- Parts: lead-time merge behavior, on-hand gating, record caps, ledger posting.
- Jobs: bay/parts/cash gates, quote basis, downtime, completion, absence of overlap/resume/pruning.
- Service: Evening booking, Night execution in `createMachinerySystem`, flat-fee full restore, cash deferral.
- Repair: dealer/yard gates, once-keyed settlement, quote versus NAV basis.
- Breakdown: live wear/roll/ground callers, pause reasons, ready-tick return, no hidden auto-resume.
- Valuation: `withRecomputedResale` is the sole machine condition write; pivot-fire structure write bypasses the structure equivalent.
- Invariants: shop caps and uniqueness.

## Not verified in this batch

- Any runtime behavior: dispatcher acceptance, seeded breakdown frequencies, actual 365-day profitability, or the interaction of shop jobs with the scheduler across phases. Marked **not re-probed**.
- No test suite or check chain was run (workspace rules). Existing tests under `tests/unit/engine/shop.test.ts` are committed artifacts and were read, not executed.
- `lat check` was not run (workspace rules forbid the full check chain; no `lat.md/` edits were made).

## Queries run

- `lat search` (no semantic key) -> no results; direct reads used instead.
- `grep` over `src/farmbench` for `manage_shop`, `shopToolEntries`, `machineSaleQuoteCents`, `fuelQualityUpliftPct`, `schedule_maintenance`, `spare-parts`, `bookCustomHireReplacement`, `assertShopState`.
- Python one-liners reading `src/farmbench/tools/input-schema-fallbacks.json` and `docs/reference/tools/machinery-22.json` (data inspection only; no app execution).

## Environment limitations

- None observed: the workspace mount was readable throughout; no EIO retries were needed.
- Semantic search was unavailable (no API key in this environment); this is a tooling limitation, not a source finding.

## Deliverable set

`README.md`, `01-orientation.md`, `02-parts.md`, `03-scheduling.md`, `04-repair-jobs.md`, `05-breakdown-avoidance.md`, `06-value-effects.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md`.
