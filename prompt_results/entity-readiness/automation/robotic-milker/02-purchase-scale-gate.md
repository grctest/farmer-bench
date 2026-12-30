# 2. Purchase and scale gate

## Scope

`buyAutomationAsset`: reject `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED` and
`INSUFFICIENT_FUNDS`; mint `AUTO-ASSET-<n>`; post `equipment`/`cash` once; call
`installGenerator` only where applicable; compute the 40-head gate from real
persisted state; leave state untouched on failure.

## Stage verdict

**Pass (source-verified).** The gates run in order before any posting; the
purchase posts once; the 40-head scale is derived from persisted herds.

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| Invalid kind refused | `operations.ts#buy_automation` + `isAutomationAssetKind` | source-verified | Pass (`UNKNOWN_PRODUCT`) |
| Unknown `linkedId` refused | `automation-assets.ts#buyAutomationAsset` | source-verified | Pass (`UNKNOWN_ID`) |
| Duplicate refused | same | source-verified | Pass (`ALREADY_INSTALLED`, mapped to `PRECONDITION_FAILED` at boundary) |
| `SCALE_NOT_MET` | same, via `scaleForAsset` | source-verified | Pass |
| `RECORD_CAP_EXCEEDED` | same (`assets.length >= 20`) | source-verified | Pass |
| `INSUFFICIENT_FUNDS` | same (`cashCents < 18,000,000`) | source-verified | Pass |
| ID sequence | `nextSequenceAfter('AUTO-ASSET', assets, sequence)` | source-verified | Pass |
| Ledger post once | `postLedgerEntry` debit `equipment`, credit `cash` | source-verified | Pass |
| `installGenerator` | only when `kind === 'generator_auto_transfer'` | source-verified | Pass (not for milker) |
| Failed purchase posts nothing | every refusal returns original `state` | source-verified | Pass |

## Full trace

- **Public tool/action**: `buy_automation` in
  `src/farmbench/tools/registry/operations.ts` (order 76, domain `operations`,
  phase `M/A/E`).
- **Exact schema**: generated closed schema; keys `action`, `assetKind`, `kind`,
  `linkedId`.
- **Registration / availability predicate**: phase `M/A/E`; no `available` or
  `prerequisite` predicate blocks it. The agent must already have enough dairy
  head and cash.
- **Handler**: reads `assetKind`/`kind` and `linkedId`; validates the kind;
  calls `buyAutomationAsset(state, kind, linkedId, state.clock)`; returns
  `OK` with profile-derived cost/maintenance/kW/labour data, or the refusal
  code plus `capitalCents`, `minScale`, `scaleBasis`, `currentScale` and an
  `enablingTool`.
- **Engine mutation**: `buyAutomationAsset` in
  `src/farmbench/engine/automation-assets.ts`.
  `scaleForAsset(state, 'robotic_milker', linkedId)` sums persisted
  `state.livestock[].head` where `speciesId === 'dairy_cow'` (optionally narrowed
  to `linkedId`). It checks `profile.minScale` (40) before the cap and cash
  gates.
  On success it mints `AUTO-ASSET-<n>` from the persisted high-water sequence
  (`programsState.funds.automation_asset_seq`) and stores `AutomationAssetState`
  at `conditionPct: 100`.
- **Posting**: a single balanced `postLedgerEntry` — debit `equipment`
  18,000,000¢, credit `cash` 18,000,000¢ — and `finance.cashCents` is recomputed
  from the ledger balance.
- **Scheduler / Night caller**: purchases do not run at Night. The installed
  asset is read by `runNightAutomations` from the next Night onward.
- **Persisted state / invariants**: `extendedSystems.automationAssets.assets`,
  `programsState.funds.automation_asset_seq`;
  `invariants-extra.ts#assertLeverageState` enforces the 20-asset cap and
  condition/install-date bounds.
- **Observation / alert**: `get_automation_status` lists the new asset; no
  purchase alert is required.
- **Ledger / NAV settlement**: `equipment` is credited/debited on the ledger;
  NAV's `automationAssets` bucket is derived from `profile.capitalCents ×
  condition / 100` (stage 10). Cash falls by 18,000,000¢ once.
- **Exact source symbols**:
  `src/farmbench/tools/registry/operations.ts#buy_automation`,
  `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#scaleForAsset`,
  `#scaleFor`, `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS`.
- **Evidence class**: `source-verified`.

## Findings

- **F-04 (Low)**: `SCALE_NOT_MET` and other refusals set
  `enablingTool: 'get_automation_status'`, which is a read-only status view and
  not a tool that raises scale. It leaves the agent without a direct next tool
  (the natural paths are `buy_livestock` or `get_herd_status`).

## Regression scenarios

- Positive: a 40-head dairy_cow herd with ≥18,000,000¢ cash buys a
  `robotic_milker`; state gains one `AUTO-ASSET-1` at 100%, cash falls by exactly
  18,000,000¢, and equipment is debited once.
- Negative: the same farm with 39 dairy cows and ample cash is refused
  `SCALE_NOT_MET`; cash, ledger and assets are bit-identical to the input. A
  duplicate purchase, cash short by 1¢, or a full 20-asset list each returns its
  specific code with no state change.
