# Stage 2: Purchase and scale gate

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_automation` is one registry entry (operations order 76, phase `M/A/E`); generated schema declares `assetKind`, `kind`, `linkedId` plus the shared key set. |
| Reachable | PASS | No `available`/`prerequisite`; callable morning/afternoon/evening. Scale is read from persisted herds, never from the caller. |
| Executed | PASS | Handler calls `buyAutomationAsset`, which gates duplicate -> scale -> cap -> cash in that order and posts once. |
| Effective | PASS | A successful purchase appends the asset, stamps the id high-water and converts cash into equipment; a refused purchase returns the input state. |
| Observable and recoverable | PASS | Refusals carry `kind`, profile numbers, `minScale`, `scaleBasis`, `currentScale`; `ALREADY_INSTALLED` maps to `PRECONDITION_FAILED` with `enablingTool: get_automation_status`. |
| Settled and durable | PASS | `automation_asset_seq` persists in `programsState.funds`; the asset array is capped and validated by `assertLeverageState`. |
| Repeatable and economical | NOT VERIFIED | No run executed; see stage 12. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `buy_automation` - `src/farmbench/tools/registry/operations.ts` (order 76, `domain: 'operations'`, `action: 'buy_automation'`, `phase: 'M/A/E'`); provider schema from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` with `assetKind`/`kind`/`linkedId` and `COMMON_TOOL_ARG_KEYS`. |
| Registration/availability | Single entry in `operationsToolEntries`; admitted by `providerVisibleTools`; `isToolAvailableInPhase` allows M/A/E only. |
| Handler | `buy_automation` invoke: validates `isAutomationAssetKind(kind)` (`UNKNOWN_PRODUCT`), reads `linkedId`, calls `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`. |
| Engine mutation | `buyAutomationAsset`: duplicate check (`ALREADY_INSTALLED`), `scaleForAsset(...) < profile.minScale` (`SCALE_NOT_MET`), `assets.length >= MAX_AUTOMATION_ASSETS` (`RECORD_CAP_EXCEEDED`), `state.finance.cashCents < profile.capitalCents` (`INSUFFICIENT_FUNDS`); then `nextSequenceAfter('AUTO-ASSET', assets, funds['automation_asset_seq'])`, `postLedgerEntry` equipment debit / cash credit, `accountBalanceCents(ledger, 'cash')`, `programsState.funds.automation_asset_seq`, `extendedSystems.automationAssets`, and `installGenerator` only for `generator_auto_transfer`. |
| Scheduler/Night caller | Not needed for purchase; the installed asset is later consumed by `runNightAutomations` and `chargeAutomationAnnualMaintenance`. |
| Persisted state/invariants | `AutomationAssetState` with `id: AUTO-ASSET-<n>`, `kind`, optional `linkedId`, install date, `conditionPct: 100`; `assertLeverageState` enforces the cap, kind and 0..100 condition. |
| Observation | `get_automation_status` assets/profiles and `projectAutomationView` rows. |
| Ledger/NAV settlement | `equipment` debit 3,200,000c / `cash` credit 3,200,000c; NAV: `automationCapitalCents` adds 3,200,000c to the `automation` bucket and cash falls by the same amount, so holding-basis profit is unchanged at purchase (forced basis drops by the 0.6 haircut). |
| Exact source symbol | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`; `src/farmbench/core/ids.ts#nextSequenceAfter`; `src/farmbench/engine/ledger.ts#postLedgerEntry`. |
| Evidence class | **source-verified**; opening cash 10,000,000c is **committed-artifact** (`src/farmbench/engine/scenario.ts` `STARTING_CASH_CENTS`). |

## Entity-specific checks

- The 200-head minimum is computed from real persisted herd state (`scaleForAsset` -> `scaleFor` -> `state.livestock[].head` filtered to `speciesId === 'layer'`); a 199-head flock is refused and a 200-head flock passes.
- Order of gates: a duplicate with a full cap and no cash still returns `ALREADY_INSTALLED`; scale is checked before the cap and cash. Every refusal returns `{ ok: false, code }` before any ledger or state write, so a failed purchase posts nothing.
- The id comes from a persisted high-water mark plus existing ids, so selling `AUTO-ASSET-1` cannot let a later purchase reuse it.
- `linkedId` is not existence-checked directly, but the scale gate makes a bogus or wrong-species link fail (`currentScale: 0`); an unlinked collector scopes the effect farm-wide.

## Findings

- [EC-F5 (Low)](findings-and-fixes.md#ec-f5): an asset bought on day 1 before the Night tick is billed the full annual maintenance that same Night because `lastMaintenanceYearIndex` is only written by the Night pass, not at install.

Back to the [pack index](README.md).
