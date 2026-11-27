# Step 4 — Apply and re-export (proposed procedure, text only)

This step describes the exact future edit sequence. No file was changed during this audit.

## 4.1 Mechanical move contract

For every new leaf in [step 3](step-3-planned-split-map.md):

1. **Before:** symbol `S` is declared in hub `H` at line range `[a,b]`.
2. **After (proposed):** `S` is declared in `H.leaf.ts` with its body, imports and documentation comment byte-identical; `H` contains `export { S } from './H.leaf.ts';` (value) or `export type { S } from './H.leaf.ts';` (type-only).
3. Every existing caller keeps importing `S` from `H`. No barrel (`index.ts`, `ops-surface.ts`, `public/**`) is edited.
4. The hub imports what it still needs from the leaf with a normal runtime import if it uses the value locally; otherwise re-export only.
5. Preserve declaration order inside aggregated arrays. A split must not reorder tool entries: `TOOL_REGISTRY` order feeds `reference:check` and golden hashes.

## 4.2 Barrel / API invariance

- `src/farmbench/public/ops-runner.ts:51-63` must remain unchanged: `ToolEnvelope`, `ToolFailureData`, `ToolSession`, `createSession`, `invokeBatch`, `invokeTool`, `isFailedEnvelope`, `isSuccessfulEnvelope`, `sessionState` all stay reachable from `runner/dispatcher.ts`.
- `src/farmbench/api-manifest.json` must stay at 1,007 entries with identical names after `bun run api:check` / `api:barrels`.
- `tools/registry.ts` imports only `financeToolEntries` (`:35,146`), `machineryToolEntries` (`:59,166`), `advancedSystemsToolEntries` (`:18,184`), `livestockToolEntries` and the work-order group; all hub names stay.
- Engine leaves stay inside `engine/**`; no engine leaf may import tools/runner/observe/persistence (`CONTRIBUTING.md:54-58`).

## 4.3 `lat.md` link and `@lat:` backlink migration

Retarget only links whose *definition* moves; keep links to hub-owned symbols.

| Link group | Current | Proposed |
|---|---|---|
| 13 narrow validity links | `lat.md/validity.md:23,25` → `validity/calibration.ts#…` | `runCalibrationSweep`, `REVENUE_GUARDRAIL` → `calibration-revenue.ts`; `evaluateCalibrationBand`, `assertCalibrationBand`, `B2_/D2_CALIBRATION_DOMAINS`, `calibrationEvidence`, `calibrateCatalogRevenue`, `evaluateCalibrationBands`, `CALIBRATION_BANDS`, `calibrationAcceptanceGate`, `CALIBRATION_DEVIATION_REVIEWS`, `deviationReviewFor` → respective leaves. Keep hub links that still resolve. |
| Weather links | `lat.md/weather.md:11,17,23,29` → `engine/weather.ts#…` | Point moved symbols to `weather-{daily,forecast,climate,hazards}.ts`; keep `weatherForRunDay` on the hub. |
| Source register | `lat.md/catalog-domains.md:17` → `source-register.ts#SOURCE_REGISTER`, `#assertSourceRegister` | Hub re-exports both; no change needed. |
| Scheduler | `lat.md/agent-readiness.md:109` → `scheduler/index.ts#runScheduler`; `lat.md/scheduler.md` | `runScheduler` stays in hub; no change. |
| Work orders | `lat.md/tool-domains.md:29`, `lat.md/compliance-trade.md:65` → `registry-work-orders.ts#createSprayWorkOrder` / `#maybeActivateCropWorkOrder` | `maybeActivateCropWorkOrder` stays; `createSprayWorkOrder` link must move to `registry-work-order-spray.ts`. |
| Livestock | `lat.md/tool-plumbing.md:11,53` → `registry-livestock.ts#manageLivestock` | Stays in hub; no change. |
| Finance/advanced/machinery | `lat.md/tool-domains.md:11`, `lat.md/tool-catalog.md`, `lat.md/agent-readiness.md:85` | All link the hub arrays, which stay; no change. |

`@lat:` comments to move with their symbol (current locations): `finance.ts:149-150`, `advanced-systems.ts:1761`, `dispatcher.ts:241,795-796`, `scheduler/index.ts:183`, `registry-livestock.ts:97`, `calibration.ts:38`, `weather.ts:54,130,610,710`, `registry-work-orders.ts:177-178`, `source-register.ts:34`, `machinery.ts:177-178`, `crop-completion.ts:1343`. `observe-views.ts` has no `@lat:` comment; nothing to move.

Every `lat.md/` section touched must keep its ≤250-character leading paragraph and wiki-link specificity (`AGENTS.md` §Section structure).

## 4.4 Unused-export baseline hazards

`scripts/check-unused-exports.ts` keys are `${path}:${name}`, so a moved export becomes a *new* key. Nine keys sit in the split targets:

- `src/farmbench/engine/scheduler/index.ts:isHaulOperation`, `:slipForOperator` (baseline `:140-141`)
- `src/farmbench/engine/weather.ts:amesSolarAnchorGapForRun`, `:wetStateForDay` (`:199-200`)
- `src/farmbench/runner/dispatcher.ts:chargeSessionRound` (`:209`)
- `src/farmbench/validity/calibration.ts:bandSource`, `:calibrateCatalogRevenue`, `:summarizeCalibration` (`:225-227`)

Proposed handling (choose one, document it): keep each name re-exported from the original hub path (preferred — path stays valid), or commit `bun run unused-exports --update` in the same change. Never delete the export: `lat.md/validity.md:23` still links two of them. Separately, 21 baseline entries are already stale (gate prints "228 accepted … 21 removed"); refresh that baseline deliberately, not as a side effect of a split.

## 4.5 Recommended implementation order

1. Data-only leaves first (`source-register.ts`, `calibration.ts` bands): no behavior, verify by canonical hash.
2. Engine observation and weather leaves (respect the 800-line function cap from the first move).
3. Tool-group leaves (`finance`, `advanced-systems`, `registry-livestock`, `machinery`, work orders).
4. `dispatcher.ts` last among behavior files; require `api:barrels` + golden + `reference:check` equality.
5. `scheduler/index.ts` and `crop-completion.ts` with function-cap checks after each move.
6. After each batch: `bun run file-size --update` once to shrink the baseline; then full `bun run check`.
