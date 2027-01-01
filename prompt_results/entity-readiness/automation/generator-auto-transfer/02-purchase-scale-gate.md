# 02 — Purchase and scale gate

## Scope verdict

**Fully functional (source-verified), with Low finding F-04.**

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed exactly once, phase M/A/E | Pass | source-verified | `src/farmbench/tools/registry/operations.ts` line 767 (`buy_automation`) |
| Schema admits `assetKind`, `kind`, `linkedId` | Pass | source-verified | `src/farmbench/tools/input-schema-fallbacks.json` (`buy_automation`) |
| Handler routes to engine | Pass | source-verified | `operations.ts` line 767 → `buyAutomationAsset` |
| `SCALE_NOT_MET` | Pass (minScale 0) | source-verified | `automation-assets.ts#buyAutomationAsset` line 152 |
| `RECORD_CAP_EXCEEDED` | Pass | source-verified | `#MAX_AUTOMATION_ASSETS` = 20, checked before cash |
| `INSUFFICIENT_FUNDS` | Pass | source-verified | cash < 2,800,000 check |
| Duplicate refusal | Pass | source-verified | `ALREADY_INSTALLED` → tool `PRECONDITION_FAILED` |
| ID minting | Pass | source-verified | `nextSequenceAfter('AUTO-ASSET', assets, funds.automation_asset_seq)` |
| Single ledger post | Pass | source-verified | `postLedgerEntry`: equipment debit / cash credit |
| Failed purchase posts nothing | Pass | source-verified | all refusal returns occur before the ledger call |
| Calls `installGenerator` | Pass | source-verified | `installGenerator(purchased, 20, 200)` in `buyAutomationAsset` |

## Trace

- **Exposed:** `buy_automation` (`operations.ts` line 767, order 76, domain
  `operations`, action `buy_automation`, phase `M/A/E`). One registry entry, no
  duplicate; no `available` predicate or domain prerequisite, so it is reachable
  from the opening state. Provider schema is generated from
  `TOOL_ARG_KEYS_BY_NAME['buy_automation']` = `["action","assetKind","kind","linkedId"]`
  plus the common key set.
- **Handler:** reads `assetKind` (alias `kind`) and `linkedId`; rejects unknown
  kinds with `UNKNOWN_PRODUCT` before calling the engine. Returns the published
  profile values in both success and refusal payloads.
- **Engine mutation:** `buyAutomationAsset` (`automation-assets.ts` line 152):
  1. rejects unknown kind / missing `auto_feeder` link / unknown linked id;
  2. rejects a duplicate same-kind asset (`ALREADY_INSTALLED`);
  3. checks `scaleForAsset(state, kind, linkedId) < profile.minScale`
     (`SCALE_NOT_MET`);
  4. checks `assets.length >= 20` (`RECORD_CAP_EXCEEDED`);
  5. checks `state.finance.cashCents < 2_800_000` (`INSUFFICIENT_FUNDS`);
  6. mints `AUTO-ASSET-<n>` from
     `nextSequenceAfter('AUTO-ASSET', assets, funds['automation_asset_seq'])` and
     persists the high-water mark in `programsState.funds.automation_asset_seq`;
  7. appends the `AutomationAssetState` with `conditionPct: 100`;
  8. posts one balanced ledger entry: `equipment` debit 2,800,000, `cash` credit
     2,800,000; recomputes `finance.cashCents` from the ledger;
  9. for `generator_auto_transfer`, returns
     `installGenerator(purchased, 20, 200)`.
- **Night caller:** none (instant tool).
- **Persisted state/invariants:** `extendedSystems.automationAssets.assets`,
  `extendedSystems.power` (gridUp true, generatorKw 20, generatorFuelL 200,
  autoTransfer true); `assertLeverageState` validates range/date/cap and
  `assertStateInvariants` runs at `runTick` (tick.ts line 122).
- **Observation/alert:** `get_automation_status` and `get_power_status` reflect
  the new asset and power seam immediately; `automationServiceObservation`
  reports condition 100.
- **Ledger/NAV:** cash −2,800,000; automation NAV bucket +2,800,000 at
  condition 100 (net zero at purchase); `equipment` ledger account +2,800,000.
- **Tool result codes:** `OK`, `UNKNOWN_PRODUCT`, `VALIDATION_ERROR`,
  `UNKNOWN_ID`, `PRECONDITION_FAILED` (reason `ALREADY_INSTALLED`),
  `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (with
  `borrow_operating_line` enabling tool), `get_automation_status` for scale
  refusals and `sell_automation` for cap refusals.

## Scale gate note

For this asset the scale gate is always satisfied because `minScale` is 0
(farm-wide infrastructure). The gate is still evaluated from real field acreage;
no caller can supply a scale. This is by design, not a bypass.

## Findings

- **F-04 (Low):** `buyAutomationAsset` computes `linkedIdIgnored` for
  `grain_dryer_controller`, `security_camera` and `generator_auto_transfer` so
  the duplicate/ID checks ignore `linkedId`, but the created asset still stores
  `linkedId`. See findings-and-fixes.md.

**Post-implementation (2026-12-30):** F-04 is implemented and verified; farm-wide
kinds no longer persist caller `linkedId`. See
`findings-and-fixes.md#Implementation status`.
