# 02 — Purchase and scale gate

## Verdict

**Fully functional** for the 200-head gate, id minting, ledger posting and atomic failure. One Low friction point: the success payload does not return the minted `assetId` (see EC-F4).

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Registration | `src/farmbench/tools/registry/operations.ts` (`buy_automation`, order 76, domain `operations`, phase `M/A/E`) | exactly one registry entry; no `available`/`prerequisite` predicate | source-verified |
| Schema | generated fallback `["action","assetKind","kind","linkedId"]`; closed (`additionalProperties:false`) | admits `assetKind`/`kind`/`linkedId`; no cost field | source-verified |
| Unknown kind | `operations.ts` handler + `isAutomationAssetKind` | `UNKNOWN_PRODUCT` before any mutation | source-verified |
| Linked-id existence | `automation-assets.ts#buyAutomationAsset` | `UNKNOWN_ID` when a non-empty `linkedId` does not exist in the right collection | source-verified |
| Duplicate | `buyAutomationAsset` duplicate filter | `ALREADY_INSTALLED` (tool maps to `PRECONDITION_FAILED`, `data.reason: 'ALREADY_INSTALLED'`) before cash moves | source-verified |
| Scale gate | `buyAutomationAsset` → `scaleForAsset(state, kind, linkedId) < profile.minScale` | `SCALE_NOT_MET` when fewer than 200 `layer` head | source-verified |
| Cap gate | `assets.length >= MAX_AUTOMATION_ASSETS` | `RECORD_CAP_EXCEEDED`, enabling tool `sell_automation` | source-verified |
| Cash gate | `state.finance.cashCents < profile.capitalCents` | `INSUFFICIENT_FUNDS`, enabling tool `borrow_operating_line` | source-verified |
| ID mint | `nextSequenceAfter('AUTO-ASSET', assets, programsState.funds.automation_asset_seq)` | `AUTO-ASSET-<n>`; high-water stored in `programsState.funds` so sale/re-purchase never reuses an id | source-verified |
| Ledger posting | `postLedgerEntry` equipment debit / cash credit at `profile.capitalCents`; cash recomputed with `accountBalanceCents` | once, only after every gate passes | source-verified |
| Generator install | `installGenerator` called only for `generator_auto_transfer` | not called for `egg_collector` | source-verified |
| Failed purchase | every failure returns `{ ok:false, code }` and the caller returns the original `state` | nothing posted, no asset appended, no seq bump | source-verified |
| Scale gate source | `scaleFor` reads `state.livestock[].head` filtered by `profile.targetSpeciesIds` (`['layer']`) | a 300-head beef herd fails `SCALE_NOT_MET` (0 layer head); 200 layer head passes | source-verified |

## Trace

- **Public tool/action:** `buy_automation` (`assetKind`, `linkedId`); response carries the profile numbers and the refusal `enablingTool`.
- **Handler:** `operations.ts` order 76 invoke → `buyAutomationAsset(state, kind, linkedId, state.clock)`.
- **Engine mutation:** append `AutomationAssetState` `{id, kind, linkedId?, installedYearIndex, installedDay, conditionPct: 100}`; post one balanced ledger entry.
- **Persisted state:** `extendedSystems.automationAssets.assets`, `programsState.funds.automation_asset_seq`, `ledger`, `finance.cashCents`.
- **Invariants:** `state/invariants-extra.ts#assertLeverageState` (asset cap, kind, condition 0..100, installed date, maintenance stamp).
- **Observation/alert:** `get_automation_status`, `projectAutomationView`, `AUTOMATION_MAINTENANCE` notice on first Night after install.
- **Exact symbols:** `buyAutomationAsset`, `scaleForAsset`, `scaleFor`, `isAutomationAssetKind`, `nextSequenceAfter`, `postLedgerEntry`, `installGenerator`.
- **Evidence class:** source-verified.

## Committed evidence

- `tests/unit/automation-fixes-rules.test.ts` "F7 scale gate counts only the enterprise the asset serves" asserts 200 layer head buys `egg_collector` and a 100-head beef herd does not buy the milker; "F8 a duplicate purchase is refused before cash moves". Cited as committed-artifact, not re-run.

## Post-remediation note (2026-12-30)

EC-F4 is implemented: `buy_automation` success data now carries the minted
`assetId` (`AUTO-ASSET-<n>`), so `set_automation assetId=<that id>` succeeds
without re-reading `get_automation_status`. Verified by
`tests/unit/engine/egg-collector-readiness.test.ts`
("EC-F4 buy_automation returns the minted assetId").

