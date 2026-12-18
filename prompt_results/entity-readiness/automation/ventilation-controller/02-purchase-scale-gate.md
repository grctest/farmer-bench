# Stage 2: Purchase and scale gate

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | The registry entry is single and provider-visible, but the exported `buy_automation` schema does not admit `linkedId` (the handler's only target argument; required for `auto_feeder`) and instead advertises an `assetId` the handler never reads (F-VC-02). |
| Reachable | PASS | Always admitted in M/A/E; the opening farm (60 layer head, 10,000,000c cash) already clears the 40-head and 1,800,000c gates. |
| Executed | PASS | `operations.ts#operationsToolEntries (buy_automation)` -> `buyAutomationAsset`; the duplicate, scale, cap and funds gates run before any ledger write. |
| Effective | PASS | Success appends one `AutomationAssetState`, stamps the high-water sequence and posts one balanced `equipment`/`cash` entry. |
| Observable and recoverable | PASS | Rejections return the code plus `capitalCents`, `annualMaintenanceCents`, `powerKw`, `minScale`, `scaleBasis` and `currentScale`; `ALREADY_INSTALLED` adds `enablingTool: get_automation_status`. |
| Settled and durable | PASS | `finance.cashCents` is recomputed from the posted ledger (`accountBalanceCents`), and the asset survives the tick on extended state. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Trace

| Link | Exact source |
|---|---|
| Public tool/action | `buy_automation` (`operations.ts`, order 76) |
| Exported schema | `input-schema-fallbacks.json` per-tool keys `[action, assetKind, kind, linkedId]` plus `COMMON_TOOL_ARG_KEYS`, then pruned by `registry.ts#mutationToolArgKeys` to words named in the description: `action`, `assetKind`, `assetId` (from COMMON, because "asset" is described) survive; `linkedId` and `kind` do not. Alias `asset_kind -> assetKind` via `registry-types.ts#TOOL_ARG_ALIASES`. |
| Handler | `operations.ts#operationsToolEntries -> buy_automation invoke` |
| Engine mutation | `automation-assets.ts#buyAutomationAsset` (lines 147-240) |
| Gates, in order | duplicate -> `SCALE_NOT_MET` (`scaleForAsset < profile.minScale`) -> `RECORD_CAP_EXCEEDED` (`assets.length >= MAX_AUTOMATION_ASSETS`) -> `INSUFFICIENT_FUNDS` (`finance.cashCents < profile.capitalCents`) |
| Id allocation | `nextSequenceAfter('AUTO-ASSET', assets, programsState.funds.automation_asset_seq)` -> `AUTO-ASSET-<n>`; the high-water is persisted back so pruning cannot recycle an id |
| Ledger | one `postLedgerEntry` with `equipment` debit and `cash` credit for `profile.capitalCents` |
| Extra install | `generator_auto_transfer` only: `power-system.ts#installGenerator(state, generationKw, fuelReserveL)` |
| Persisted state | asset appended; `programsState.funds.automation_asset_seq` stamped; `finance.cashCents` derived from the ledger |
| Invariant | `assertLeverageState` cap/kind/condition; `assertLedgerBalanced` through the invariant hub |
| Observation/alert | `projectAutomationView` lists the asset next Night onward; `get_automation_status` reads it immediately |
| Evidence class | source-verified |

## Entity-specific checks

- **All three required rejections exist.** `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED` and `INSUFFICIENT_FUNDS` are returned literally by `buyAutomationAsset`. `ALREADY_INSTALLED` is the fourth engine refusal and the tool boundary maps it to the registered `PRECONDITION_FAILED` with `reason: 'ALREADY_INSTALLED'` and `enablingTool: 'get_automation_status'`.
- **A failed purchase posts nothing.** Every refusal returns before the `postLedgerEntry` call, so ledger, cash and assets are the original references.
- **Scale is real state.** On the canonical opening, `scaleForAsset(state, 'ventilation_controller')` is 60 (the layer herd), above `minScale` 40.
- **Minted id.** `AUTO-ASSET-1` on the first purchase, then the persisted high-water keeps it monotonic even after a sale removes the record.
- **Posting once.** One purchase = one balanced entry; the handler has no second posting path.
- **Duplicate rule.** A second unit of the same kind is refused unless both the existing and the new purchase carry distinct `linkedId`s (`automation-assets.ts`, lines 162-169). An unlinked controller cannot coexist with a linked one.
- **Target argument exposure (F-VC-02).** `buyAutomationAsset` reads only `linkedId` (and `assetKind`/`kind`). `mutationToolArgKeys` prunes the provider surface to description words, so `linkedId` is absent from the exported schema even though it is the one argument that scopes the asset to a herd; `assetId` survives only because the description says "asset", and the handler ignores it (a caller sending it can be rejected as an unsupported arg). For `auto_feeder` the engine makes `linkedId` mandatory, so a schema-conforming purchase of that kind cannot succeed.

## Notes (not ranked findings)

- `linkedId` is not validated against herd/field ids by the engine. For the ventilation controller a bogus id fails indirectly as `SCALE_NOT_MET` with `currentScale: 0`, which is a misleading code for a typo; a direct `UNKNOWN_ID` would be clearer.
- `RECORD_CAP_EXCEEDED` and `INSUFFICIENT_FUNDS` name no enabling tool even though `sell_automation` and `borrow_operating_line` exist. Recorded here as actionability friction, not a ranked finding.

## Findings

- F-VC-02 (Medium): exported argument surface does not match the handler (`linkedId` pruned here; `assetId` pruned on `set_automation`).

Back to the [pack index](README.md).
