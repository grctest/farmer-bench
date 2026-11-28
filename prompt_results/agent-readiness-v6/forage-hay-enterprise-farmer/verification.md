# Verification — Forage and hay enterprise farmer

Current-source re-audit (batch 064). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified**: direct reads of `lat.md/` docs and named registry/engine symbols with live-caller searches.
- **committed-artifact**: reference baseline marks seeds 1–3 unprofitable; not proof of runtime.
- **historical**: prior leads retained only where reconfirmed.
- **runtime-probed**: none (no dispatcher probe, test chain, or model provider).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F23-01 | Open (High) | `markets.ts#sell_forage` still passes caller-derived `cropId` to `resolveCertificationSale`; no lot-provenance crop id is read. | **Still open** |
| V23-01 | Fixed | `manage_forage status` publishes `FORAGE_CROPS`/`FORAGE_STORAGE` bands. | **Remains fixed** |
| Delayed-lab lead | Fixed | `FORAGE_TEST_TURNAROUND_DAYS` has callers in `forage.ts` and `letters.ts`. | **Remains fixed** |
| Night caller | Wired | `advanceForageNight` called from `labor-system.ts#runNightDomainPasses`. | **Confirmed** |
| manage_forage registration | Wired | `forageToolEntries` is the single registration with `schedule|test|budget|status` actions. | **Confirmed** |

## Claims deliberately not made

- No claim that a mow/rake/bale/sell dispatcher sequence executed successfully.
- No claim of persona profitability; economics unverified and reference unprofitable.

## Sources read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/information-programs.md`, `lat.md/weather.md`, `lat.md/environmental-systems.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`; and source files `tools/registry-work-order-forage.ts`, `tools/registry/markets.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `engine/forage.ts`, `engine/forage-constants.ts`, `engine/crop-operations.ts`, `engine/scheduler/index.ts`, `engine/labor-system.ts`, `engine/livestock-nutrition.ts`, `engine/markets.ts`, `engine/storage-logistics.ts`, `engine/lender.ts`, `engine/certifications.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/scoring.ts`, `engine/state/nav.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `runner/dispatcher.ts`.
