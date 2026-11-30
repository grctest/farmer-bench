# Verification — Custom-hire operator (selling field services)

Current-source re-run (rerun3 / batch-047). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified** — direct reads of named registry/engine symbols and their live callers in current `src/`.
- **committed-artifact** — dated reference baseline; not proof that today's source behaves identically at runtime.
- **historical** — prior leads retained only where current source reconfirms them.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no `bun test`/check chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F26-01 | Open (High) | `custom-job-market.ts#customJobFieldEffect` now reads `const workOrder: WorkOrderState = order;` — the `operation: 'till'` override is gone. | FIXED — removed from open findings |
| F26-02 | Open (Low) | No dedicated fallback entry for `quote_custom_job`/`accept_custom_job`; keys validate via `COMMON_TOOL_ARG_KEYS`. | Still open |
| V26-01 | Fixed | `settleDueContractorBookings` called from `labor-system.ts`. | Remains fixed |

## Symbol and caller checks

| Checked symbol / behavior | Current-source result | Class |
|---|---|---|
| customJobFieldEffect | Current assignment `const workOrder: WorkOrderState = order;` (no till override). | source-verified |
| quote_custom_job / accept_custom_job registration | Single entries in `registry/market-channels.ts`. | source-verified |
| Fallback keys | `offerId`, `daysLate`, `completed` present only in shared/common key sets, not per-tool. | source-verified |
| Night booking settlement | `coop-system.ts#settleDueContractorBookings` called from `labor-system.ts`. | source-verified |

## Claims deliberately not made

- No assertion that any dispatcher path executed successfully at runtime.
- No claim of seed-1 or persona profitability; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).
- No claim that a helper, constant, or notice without a live caller constitutes an implemented loop.

## Sources read

lat.md/agent-readiness.md, lat.md/remediation-state.md, lat.md/code-quality-improvements.md, lat.md/tool-catalog.md, lat.md/tool-plumbing.md, lat.md/tools.md, lat.md/navigation.md, lat.md/state-model.md, lat.md/state-seams.md, lat.md/invariants.md, lat.md/season-workflows.md; src/farmbench/tools/registry.ts, src/farmbench/tools/input-schema-fallbacks.ts, src/farmbench/runner/dispatcher.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/scoring.ts, src/farmbench/engine/state/invariants.ts. Also lat.md/enterprise-economics.md, lat.md/machinery-labor.md, lat.md/community-welfare.md, lat.md/scheduler.md, lat.md/finance.md, lat.md/finance-night.md, lat.md/tool-domains.md; tools/registry/market-channels.ts, tools/registry/finance.ts, tools/registry/machinery.ts, tools/registry/markets.ts, tools/registry/shop.ts, tools/registry/community.ts, engine/custom-job-market.ts, engine/ancillary-income.ts, engine/contractor-capacity.ts, engine/coop-system.ts, engine/equipment-acquisition.ts, engine/shop.ts, engine/reputation.ts, engine/community.ts, engine/finance.ts.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`; changed files `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
