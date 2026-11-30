# Verification — Forage and hay enterprise farmer

Current-source re-run (rerun3 / batch-047). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified** — direct reads of named registry/engine symbols and their live callers in current `src/`.
- **committed-artifact** — dated reference baseline; not proof that today's source behaves identically at runtime.
- **historical** — prior leads retained only where current source reconfirms them.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no `bun test`/check chain, no live model provider (no operator authorization).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F23-01 | Open (High) | Direct read of `markets.ts#sell_forage` still shows `cropId = marketCropId(stringArgAny(input, 'cropId', 'crop') || 'alfalfa')` passed to `resolveCertificationSale`. | Still open |
| V23-01 | Fixed | `manage_forage status` publishes eligible crops and storage bands. | Remains fixed |
| V23-02 | Fixed | `FORAGE_TEST_TURNAROUND_DAYS` consumed in `forage.ts` and `letters.ts`. | Remains fixed |

## Symbol and caller checks

| Checked symbol / behavior | Current-source result | Class |
|---|---|---|
| manage_forage single registration | `registry-work-order-forage.ts#forageToolEntries` only; actions `schedule|test|budget|status`. | source-verified |
| FORAGE_CROPS / FORAGE_STORAGE | `FORAGE_CROPS` in `engine/forage.ts`; `FORAGE_STORAGE` now in `engine/forage-constants.ts`. | source-verified |
| advanceForageNight live caller | `engine/labor-system.ts` Night sequence. | source-verified |
| FORAGE_TEST_TURNAROUND_DAYS | `engine/forage-constants.ts`, used by `forage.ts` and `letters.ts`. | source-verified |
| settled hay in NAV | `detailedNavSync` and `scoreFarmRun` consume stored inventory once. | source-verified |

## Claims deliberately not made

- No assertion that any dispatcher path executed successfully at runtime.
- No claim of seed-1 or persona profitability; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).
- No claim that a helper, constant, or notice without a live caller constitutes an implemented loop.

## Sources read

lat.md/agent-readiness.md, lat.md/remediation-state.md, lat.md/code-quality-improvements.md, lat.md/tool-catalog.md, lat.md/tool-plumbing.md, lat.md/tools.md, lat.md/navigation.md, lat.md/state-model.md, lat.md/state-seams.md, lat.md/invariants.md, lat.md/season-workflows.md; src/farmbench/tools/registry.ts, src/farmbench/tools/input-schema-fallbacks.ts, src/farmbench/runner/dispatcher.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/scoring.ts, src/farmbench/engine/state/invariants.ts. Also lat.md/crops.md, lat.md/crop-operations.md, lat.md/livestock-systems.md, lat.md/livestock.md, lat.md/information-programs.md, lat.md/weather.md, lat.md/environmental-systems.md, lat.md/scheduler.md, lat.md/simulation.md, lat.md/marketing-channels.md, lat.md/events-markets.md, lat.md/finance.md, lat.md/scoring.md, lat.md/state-seams.md; tools/registry-work-order-forage.ts, tools/registry/markets.ts, engine/forage.ts, engine/forage-constants.ts, engine/crop-operations.ts, engine/labor-system.ts, engine/certifications.ts, engine/markets.ts, engine/state/invariants-extra.ts, engine/state/nav.ts.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`; changed files `src/farmbench/engine/lender.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/markets.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
