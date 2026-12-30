# 02 — Purchase and scale gate

## Public surface

- **Tool/action:** `buy_automation`, domain `operations`, phase `M/A/E`, registered once at `tools/registry/operations.ts` (order 76).
- **Input schema:** generated from the closed fallback arg keys `['action','assetKind','kind','linkedId']`; no caller can supply price, scale, power or maintenance.
- **Handler:** `operations.ts#buy_automation` validates `isAutomationAssetKind(kind)` then calls `buyAutomationAsset(state, kind, linkedId, state.clock)`.

## Engine trace (`automation-assets.ts#buyAutomationAsset`)

Gate order (each failure returns `{ok:false, code}` with the original `state` — nothing is posted):

1. `UNKNOWN_PRODUCT` — profile missing.
2. `VALIDATION_ERROR` — `auto_feeder` without `linkedId` (not applicable to ventilation).
3. `UNKNOWN_ID` — non-empty `linkedId` not found in `state.livestock` (head basis).
4. `ALREADY_INSTALLED` — any existing same-kind asset when `linkedId` is unset or the existing asset is unscoped; same-kind duplicate otherwise. Tool boundary maps this to `PRECONDITION_FAILED` with `reason: 'ALREADY_INSTALLED'`.
5. `SCALE_NOT_MET` — `scaleForAsset(state, kind, linkedId) < profile.minScale` (40 head).
6. `RECORD_CAP_EXCEEDED` — `assets.length >= MAX_AUTOMATION_ASSETS` (20).
7. `INSUFFICIENT_FUNDS` — `state.finance.cashCents < profile.capitalCents` (1,800,000).

Success:

- ID via `nextSequenceAfter('AUTO-ASSET', assets, programsState.funds['automation_asset_seq'])` → `AUTO-ASSET-<n>`; the sequence is persisted in `programsState.funds.automation_asset_seq`.
- Asset record: `{id, kind, linkedId?, installedYearIndex, installedDay, conditionPct: 100}`.
- Ledger: `postLedgerEntry(..., 'Automation purchase: Ventilation controller', [debit equipment 1_800_000, credit cash 1_800_000])`.
- `finance.cashCents` recomputed from the ledger (`accountBalanceCents`).
- `installGenerator` is called only when `kind === 'generator_auto_transfer'`; not applicable here.

Refusal payloads include `capitalCents`, `annualMaintenanceCents`, `powerKw`, `minScale`, `scaleBasis`, `currentScale` and an `enablingTool` (`borrow_operating_line` / `sell_automation` / `get_automation_status`).

## Non-destructive failure check

Every gate in §"Gate order" precedes the `postLedgerEntry` call, so a rejected purchase can never post cash, mint equipment, append an asset or advance the ID sequence.

## Evidence matrix

| Gate / action | Source symbol | Evidence |
|---|---|---|
| Scale gate from persisted head | `automation-assets.ts#scaleForAsset` → `#scaleFor` | source-verified |
| `SCALE_NOT_MET` | `automation-assets.ts#buyAutomationAsset` | source-verified |
| `RECORD_CAP_EXCEEDED` | `automation-assets.ts#buyAutomationAsset` + `MAX_AUTOMATION_ASSETS` | source-verified |
| `INSUFFICIENT_FUNDS` | `automation-assets.ts#buyAutomationAsset` | source-verified |
| ID mint `AUTO-ASSET-<n>` persisted | `automation-assets.ts#buyAutomationAsset`, `core/ids.ts#nextSequenceAfter` | source-verified |
| Single equipment/cash posting | `ledger.ts#postLedgerEntry` | source-verified |
| No post on failure | gate ordering in `buyAutomationAsset` | source-verified |
| Generator install seam (other kinds) | `power-system.ts#installGenerator` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
