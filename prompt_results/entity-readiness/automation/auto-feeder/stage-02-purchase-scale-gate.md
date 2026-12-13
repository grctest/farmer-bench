# Stage 2 - Purchase and scale gate

**Verdict: Fully functional at the engine; one provider-schema discoverability defect (AF-M3).**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Exposed | Pass with caveat | source-verified | `buy_automation` registered, domain `operations`, phase `M/A/E`, no `available`/`prerequisite` gate (`src/farmbench/tools/registry/operations.ts:673-715`); provider-visible through `src/farmbench/tools/registry.ts#providerVisibleTools` (986-988) |
| Schema admits handler args | **Partial** | source-verified | handler reads `assetKind`/`kind` and `linkedId` (operations.ts:681,688). `linkedId` is dropped from the provider schema by `src/farmbench/tools/registry.ts#mutationToolArgKeys` (347-368) plus `#fallbackInputSchema` (390-420); see AF-M3 |
| `auto_feeder` requires a herd link | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (157-159) returns `VALIDATION_ERROR` when `linkedId` is empty |
| Duplicate refused | Pass | source-verified | same-kind/same-link duplicate -> `ALREADY_INSTALLED` (164-171); tool maps it to `PRECONDITION_FAILED` with `reason` and `enablingTool: get_automation_status` (operations.ts:699-713) |
| Scale gate (40 head) | Pass | source-verified | `scaleForAsset(state, kind, linkedId) < profile.minScale` -> `SCALE_NOT_MET` (172-174); scale is from real herd state (stage 1) |
| Record cap | Pass | source-verified | `assets.length >= MAX_AUTOMATION_ASSETS` -> `RECORD_CAP_EXCEEDED` (175-177) |
| Cash gate | Pass | source-verified | `state.finance.cashCents < profile.capitalCents` -> `INSUFFICIENT_FUNDS` (178-180) |
| Id minting | Pass | source-verified | `nextSequenceAfter('AUTO-ASSET', assets, funds['automation_asset_seq'])` (181-185), `id: AUTO-ASSET-<n>` (186-193); `src/farmbench/core/ids.ts#nextSequenceAfter` (226-242) |
| Single capital posting | Pass | source-verified | one `equipment` debit / `cash` credit for `profile.capitalCents` (194-210); cash re-read from the ledger (214-217) |
| Generator install only where applicable | Pass | source-verified | `installGenerator` only for `generator_auto_transfer` (231-240); not the feeder |
| Failed purchase posts nothing | Pass | source-verified | every rejection returns before `postLedgerEntry` (156-180) |
| Observable | Pass | source-verified | success returns `costCents`; failure returns the specific code; duplicate carries an enabling tool |

## Trace

1. `invokeTool` -> `validateToolArgs` -> `availableToolsForSession` -> `buy_automation.invoke`.
2. Handler resolves `kind` via `isAutomationAssetKind` (`automation-assets.ts:66-70`) and calls `buyAutomationAsset`.
3. Engine returns a new state with one asset and a balanced ledger posting, or `{ok:false, code}` with the original state.

## Defect

**AF-M3 (Medium).** The provider-visible schema for `buy_automation` omits `linkedId`, although `auto_feeder` cannot be bought without it. The omission comes from the described-word filter in `mutationToolArgKeys` (the description never says "linked"). The resulting `VALIDATION_ERROR` carries only `{kind}` (operations.ts:697-714), so the agent is not told which argument is missing or which tool/argument fixes it. `linkedId` is still accepted by the broad validation schema (`ALL_TOOL_ARG_KEYS` includes it via `input-schema-fallbacks.json`), so a caller that guesses the key succeeds.
