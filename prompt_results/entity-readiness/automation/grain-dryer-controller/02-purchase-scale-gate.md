# Stage 2: Purchase and scale gate

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One `buy_automation` registration; schema admits `assetKind`/`kind` and `linkedId`. |
| Reachable | PASS | Phase `M/A/E`, no domain prerequisite. Opening farm has 40 field acres, so the 60-acre gate requires additional land - an intended late-stage gate, not hidden state. Cash 10,000,000c covers 900,000c. |
| Executed | PASS | Handler validates the kind then calls `buyAutomationAsset`, which mints `AUTO-ASSET-<n>` and posts exactly one balanced entry. |
| Effective | PASS | Installed asset appears on `extendedSystems.automationAssets.assets` and in the `automationAssets` NAV bucket. |
| Observable and recoverable | PASS | Success echoes cost and profile values; refusals echo `minScale`, `scaleBasis`, `currentScale`; duplicate names `get_automation_status`. |
| Settled and durable | PASS | `nextSequenceAfter('AUTO-ASSET', assets, funds['automation_asset_seq'])` prevents id reuse after a sale; ledger `cash` is re-derived with `accountBalanceCents`. |
| Repeatable and economical | PASS | One controller per farm (duplicate refused); the seller path exists via `sell_automation`. Economics assessed in stage 12. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `buy_automation` with `kind: "grain_dryer_controller"`; `assetKind`/`kind` alias family. | source-verified |
| Registration/availability predicate | `operationsToolEntries` order 76; no state predicate; phase `M/A/E`. | source-verified |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` → `buyAutomationAsset(state, kind, linkedId, state.clock)`. | source-verified |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`: duplicate → scale → cap → cash → id → ledger → append asset → `installGenerator` only for `generator_auto_transfer`. | source-verified |
| Scheduler/Night caller | None at purchase; the installed asset is later read by `runNightAutomations`. | source-verified |
| Persisted state/invariants | `AutomationAssetState {id, kind, linkedId?, installedYearIndex, installedDay, conditionPct, lastMaintenanceYearIndex?}`; `assertLeverageState` caps the list at 20 and bounds condition 0..100. | source-verified |
| Observation | `buy_automation` result data (cost, capital, maintenance, kW, saved/required hours); `get_automation_status`. | source-verified |
| Ledger/NAV settlement | Debit `equipment` 900,000 / credit `cash` 900,000; `finance.cashCents` re-derived; NAV adds `automationCapitalCents` 900,000 at condition 100. | source-verified |
| Exact source symbol | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `src/farmbench/tools/registry/operations.ts#operationsToolEntries`. | source-verified |

## Entity-specific checks

- **Rejection set.** `UNKNOWN_PRODUCT` (unknown kind), `VALIDATION_ERROR` (auto_feeder without a linked herd), `ALREADY_INSTALLED` (same kind/link), `SCALE_NOT_MET` (enterprise scale below the profile minimum), `RECORD_CAP_EXCEEDED` and `INSUFFICIENT_FUNDS` are all returned before any ledger posting or asset append (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`). The tool boundary maps `ALREADY_INSTALLED` to the registered `PRECONDITION_FAILED` code and keeps the engine reason in `data.reason`.
- **Scale is real state.** For the canonical opening, `scaleForAsset(state, 'grain_dryer_controller')` is 40 acres (F-001 is `acres: 40` in `src/farmbench/engine/scenario.ts#buildStartingState`) and 40 < 60, so a first-day purchase is refused `SCALE_NOT_MET`. Leasing or buying another parcel creates a field and raises the sum (`src/farmbench/tools/registry/leases.ts#leasesToolEntries` appends `fields`).
- **One posting.** The single `postLedgerEntry` carries one `equipment` debit and one `cash` credit; a refusal returns the original `state` reference, so nothing posts.
- **Id minting.** `nextSequenceAfter` respects both the live asset list and the persisted `automation_asset_seq` high-water, so selling `AUTO-ASSET-3` cannot make a later purchase reuse `3`.
- **Optional `linkedId`.** For the dryer the value is persisted but unused by the effect. When supplied, `scaleForAsset` narrows the acreage to that field id; a typo or a small named field therefore presents as `SCALE_NOT_MET` rather than `UNKNOWN_ID` (see GDC-12).

## Findings

- `GDC-12` **Medium** - the 60-acre gate sums raw field acres and the optional `linkedId` can hide the farm-wide scale (details in findings-and-fixes.md).

Back to the [pack index](README.md).
