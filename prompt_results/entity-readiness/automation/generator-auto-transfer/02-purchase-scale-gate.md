# Stage 2 - Purchase and scale gate

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: the purchase path is traced statically and is *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | `buy_automation` with generated schema. The provider schema exposes `assetKind` (and a meaningless `assetId`), but **not** `linkedId`, which the handler reads. | `src/farmbench/tools/registry/operations.ts` 703-765; `src/farmbench/tools/registry.ts#fallbackInputSchema` (435-465), `#mutationToolArgKeys` (392-413); committed schema `docs/reference/tools/operations-5.json` | source-verified / committed-artifact |
| Registration/availability predicate | One entry, domain `operations`, phase `M/A/E`, no prerequisite or availability predicate; always admitted. | `operations.ts` 706-711; `registry.ts#availableToolsForState` (1054-1088) | source-verified |
| Handler | Rejects an unknown kind with `UNKNOWN_PRODUCT`; otherwise delegates to `buyAutomationAsset` and maps `ALREADY_INSTALLED` to `PRECONDITION_FAILED` + `enablingTool: get_automation_status`. | `operations.ts` 712-763 | source-verified |
| Engine mutation | Gate order: duplicate (162-169) → scale (170-172) → cap (173-175) → cash (176-178). Then id `AUTO-ASSET-<n>` from `nextSequenceAfter` (179-191), one balanced `equipment`/`cash` posting (192-208), persisted asset + sequence high-water (209-227), then `installGenerator(20 kW, 200 L)` for this kind (228-239). | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (147-240); `src/farmbench/core/ids.ts#nextSequenceAfter` (363-379) | source-verified |
| Scheduler/Night caller | None at purchase; the installed power is consumed by `runNightAutomations` and `advancePowerNight` on later Nights (stage 7). | `src/farmbench/engine/automation.ts#runNightAutomations` (547-876) | source-verified |
| Persisted state/invariants | `automationAssets.assets` grows by one; `programsState.funds['automation_asset_seq']` advances; `extendedSystems.power` gains `generatorKw +20`, `generatorFuelL +200`, `autoTransfer: true`. Invariants check cap/kind/condition only. | `automation-assets.ts` (184-227); `power-system.ts#installGenerator` (477-521); `invariants-extra.ts#assertLeverageState` (350-366) | source-verified |
| Observation | `get_automation_status` shows the new asset and `get_power_status` shows 20 kW/200 L/autoTransfer. | `operations.ts` 884-926, 973-1044 | source-verified |
| Ledger/NAV settlement | Exactly one `equipment` debit and one `cash` credit of 2,800,000¢; NAV converts cash to the `automationAssets` bucket at 100% condition. No post on any refusal (all refusals precede line 192). | `automation-assets.ts` (192-227); `scoring.ts#automationCapitalCents` (349-359) | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| The 0-acre minimum is computed from persisted field acres and is always satisfied. | `scaleForAsset` → `scaleFor(state, 'acres')`; `0 < 0` is false (`automation-assets.ts` 170). | source-verified |
| `RECORD_CAP_EXCEEDED` fires at 20 installed assets. | `automation-assets.ts` 173-175; `MAX_AUTOMATION_ASSETS` 58. | source-verified |
| `INSUFFICIENT_FUNDS` fires below 2,800,000¢ cash. | `automation-assets.ts` 176-178. | source-verified |
| A failed purchase posts nothing and mints nothing. | Every refusal returns before the ledger posting at line 192. | source-verified |
| A duplicate of any kind is refused before cash moves... **except** when `linkedId` differs. | `automation-assets.ts` 162-169: the duplicate predicate is `linkedId === undefined || asset.linkedId === undefined ? true : asset.linkedId === linkedId`. | source-verified |
| The generator install is additive, not idempotent. | `installGenerator` adds `Math.max(0, kw)`/`Math.max(0, fuelL)` to prior values (`power-system.ts` 489-490). | source-verified |
| `linkedId` is accepted at dispatch but not shown in the provider schema. | In `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.json`) so dispatch accepts it; absent from `docs/reference/tools/operations-5.json`. | source-verified / committed-artifact |

## Findings

### GAT-10 - Duplicate-purchase guard bypassable through distinct `linkedId` (Medium)

`buyAutomationAsset`'s comment says "A second unit of the same kind ... is refused ... the generator install is likewise a one-time event, not additive capacity from a duplicate switch." The predicate, however, treats two assets as duplicates only when either has no `linkedId` or both share one. Buying `generator_auto_transfer` with `linkedId: 'H-1'` and again with `linkedId: 'H-2'` therefore succeeds; each install adds another 20 kW and 200 L through `installGenerator`. `linkedId` is not in the exported `buy_automation` schema, so the path is hidden rather than documented. Combined with GAT-01 (selling any one switch clears all power), the second unit is also silently destroyed by a sale.

- **Fix:** in `buyAutomationAsset`, for kinds whose Night effect ignores `linkedId` (`generator_auto_transfer`, `security_camera`), refuse a same-kind duplicate regardless of `linkedId`; or store per-asset power contributions and validate `linkedId` against a real herd/field.
- **Positive regression:** with one switch installed, `buy_automation {assetKind:'generator_auto_transfer', linkedId:'H-2'}` returns `PRECONDITION_FAILED` and cash/power are unchanged.
- **Negative regression:** `buy_automation {assetKind:'auto_feeder', linkedId:'H-2'}` still succeeds for a second herd.
