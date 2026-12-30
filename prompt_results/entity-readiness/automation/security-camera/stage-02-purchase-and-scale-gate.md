# Stage 2 — Purchase and scale gate

## What was checked

`buy_automation` (`operations.ts:767`, phase `M/A/E`, domain `operations`,
always exposed) validates `assetKind` against `isAutomationAssetKind`, then
calls `buyAutomationAsset` (`automation-assets.ts:152`). In order:

1. Unknown kind → `UNKNOWN_PRODUCT` (handler, before engine).
2. `auto_feeder` requires a `linkedId` → `VALIDATION_ERROR` (not applicable to
   the camera).
3. `linkedIdIgnored` is `true` for `security_camera`, so no linked-enterprise
   existence check is done (finding SC-M6).
4. Duplicate: for farm-wide kinds any existing same-kind asset is refused with
   `ALREADY_INSTALLED` → mapped at the tool boundary to `PRECONDITION_FAILED`
   with `reason: 'ALREADY_INSTALLED'`.
5. Scale gate: `scaleForAsset(state, kind, linkedId) < profile.minScale` →
   `SCALE_NOT_MET`. For the camera `minScale = 0`, so the gate evaluates from
   persisted field acres and passes; the code path exists for other kinds.
6. Cap: `assets.length >= MAX_AUTOMATION_ASSETS (20)` → `RECORD_CAP_EXCEEDED`.
7. Cash: `state.finance.cashCents < 400_000` → `INSUFFICIENT_FUNDS`.
8. ID: `nextSequenceAfter('AUTO-ASSET', assets, funds['automation_asset_seq'])`
   (`core/ids.ts:363`) → `AUTO-ASSET-<n>`; the sequence is persisted in
   `programsState.funds.automation_asset_seq`, so a later purchase cannot reuse
   an id.
9. Ledger: one `postLedgerEntry` (`ledger.ts:150`) debits `equipment` 400,000
   and credits `cash` 400,000; `finance.cashCents` is recomputed with
   `accountBalanceCents`.
10. `installGenerator` is called only for `generator_auto_transfer`; not for
    the camera.

Failure paths return `{ ok: false, code }` from the engine and the handler
returns the original `state` unchanged, so a failed purchase posts no ledger
entry and adds no asset.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | `buy_automation` (`operations.ts:767`), args `assetKind` (alias `kind`), `linkedId` |
| Provider schema | `buy_automation` provider keys: `action`, `assetKind`, `kind`, `linkedId` (from the fallback table; no alias pairs declared) |
| Availability | phase `M/A/E`, no `available` predicate; dry-run wrapped (`operations` is in `DRY_RUN_DOMAINS`) |
| Handler | `operations.ts:767` → `isAutomationAssetKind` → `buyAutomationAsset` |
| Engine mutation | append `AutomationAssetState`, ledger entry, funds sequence |
| Scheduler / Night caller | n/a (synchronous) |
| Persisted state | `extendedSystems.automationAssets.assets`, `ledger`, `finance.cashCents`, `programsState.funds.automation_asset_seq` |
| Invariants | `assertLeverageState` (cap, condition, dates), ledger balance invariant |
| Observation / alert | `get_automation_status.assets` lists the new asset |
| Ledger / NAV | equipment debit / cash credit once; NAV moves cash −400,000 and automation +400,000 (stage 10) |
| Exact source symbol | `buyAutomationAsset` (`automation-assets.ts:152`), `nextSequenceAfter` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| Gate order and codes | `automation-assets.ts:152-235` | source-verified |
| `AUTO-ASSET-<n>` id and persisted sequence | `automation-assets.ts:216-222`, `core/ids.ts:363` | source-verified |
| One equipment/cash posting | `automation-assets.ts:223-243` | source-verified |
| `installGenerator` only for generator | `automation-assets.ts:258-262` | source-verified |
| Failed purchase mutates nothing | `operations.ts:800-831` returns `state` | source-verified |
| `currentScale` disclosed on refusal | `operations.ts:815` | source-verified |

## Outcome

**Fully functional** for the camera (the `SCALE_NOT_MET` branch is unreachable
at `minScale = 0` by design). Minor schema finding SC-M6 in
[findings-and-fixes.md](findings-and-fixes.md).

