# Stage 1: Orientation — feed-hazard auditor farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

## Verdict
Technical support: **Partially functional** — herd/storage reads and observation expose reserve quality, moisture and risk readouts, but the feed-lot quarantine sub-action is absent from the advertised tool schema and description.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Feed handlers exposed once | `manage_livestock` `tools/livestock/livestock.ts:81-95`; `storageToolEntries` `tools/registry/storage.ts:1502+`; `inputsToolEntries` `tools/registry/inputs.ts:136+`; `observabilityToolEntries` `tools/registry/observability.ts:2569+` | source-verified | pass |
| Storage status readouts (mycotoxin, heating) | `get_storage_status` `tools/registry/observability.ts:203-315` calls `preSaleStorageRiskView` `:315` | source-verified | pass |
| Reserve quality visible | `reserveQualityReport` `engine/livestock-reserves.ts:295`; consumers `observe-alerts.ts:2117`, `livestock-ration.ts:1337` | source-verified | pass |
| Welfare/herd status visible | `get_welfare_report` `tools/registry/animal-care.ts:753`; `get_herd_status` projected in observation | source-verified | pass |
| Quarantine/hold/dispose discoverable | `feedSafetyFollowup` `registry-livestock-followups.ts:1178+` but **not** in `manage_livestock` description `livestock.ts:90` nor generated schema keys (`input-schema-fallbacks.json`, 72 keys lack `feedSafetyAction`/`inventoryLotId`) | source-verified | gap |

## Complete trace
- **Tools/schemas**: `manage_livestock` (livestock, M/A/E, `available: state.livestock.length>0`, `prerequisite:'livestock'`); `manage_storage` (dry/dry_batch/aerate/hold_flowers/move at `tools/registry/storage.ts:1515-1531`).
- **Dispatcher**: `invokeToolCore` unknown-tool/phase/prerequisite/schema gates `runner/dispatcher.ts:971-1228`; generated tools use permissive `validationSchemaFor(domain)` (`:234-253`), so undeclared sub-actions pass validation despite a closed provider schema.
- **Handler/engine**: `manageLivestock` delegates to followups registry `registry-livestock.ts:120-124`.
- **Observation**: `engine/observe-views.ts` projects reserves; `engine/observe-alerts.ts:2117` uses reserve quality.
- **Settlement/invariants**: `postLedgerEntry` (engine/ledger.ts) for feed/disposal; `assertStateInvariants` engine/state/invariants.ts.
- **Finding**: F3 (Medium).
