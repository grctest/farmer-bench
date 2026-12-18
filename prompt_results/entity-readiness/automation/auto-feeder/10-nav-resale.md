# Stage 10: NAV, resale and repeatability

**Stage verdict: Partially functional** — evidence class **source-verified** for NAV/resale; second-season behaviour not runtime-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `automationAssets` is a typed NAV bucket with a basis label and a producer row; `sell_automation` is registered (order 76.5) with an explicit `assetId` schema. |
| Reachable | PASS | Resale accepts any installed asset id; liquidity is condition-scaled. |
| Executed | PASS | `sellAutomationAsset` posts the sale ledger pair, removes the asset and clears installed generator power when the generator asset is sold. |
| Effective | PASS | NAV falls by the condition-priced asset value and rises by the cash proceeds; a 100%-condition sale is NAV-neutral (ignoring the 0.6 forced-sale haircut). |
| Observable and recoverable | PASS | The sale result reports proceeds, kind, condition and capital; `get_automation_status` lists remaining assets. |
| Settled and durable | PASS | One posting per sale; asset removed; the equipment ledger gets the credit; cash is recomputed from the ledger. |
| Repeatable and economical | NOT VERIFIED | A second season was not run. Persistence is structural (assets and rules live in `extendedSystems`, which is part of the persisted state), but no runtime round-trip was performed. |

## Trace

- `src/farmbench/engine/scoring.ts#automationCapitalCents` (348–359): sums `round(capitalCents × condition/100)` over installed assets.
- Bucket assembly: `assembleNav` prices it at line 904; it is included in `total` (963), in the `NavBreakdown` (986), labelled `basis` (`NAV_BUCKET_BASES`, line 136), haircut 0.6 in forced liquidation (line 1066), 1 in raw/holding (`RAW_HAIRCUTS`, line 1098), with producer `extendedSystems.automationAssets.assets` (`NAV_BUCKET_PRODUCERS`, lines 194–197).
- Terminal settlement: `terminalSettlementPayout`'s insolvency recoveries count `automationAssets` inside the equipment recovery bucket once (line 1726), not with structures or power.
- No double count: the machinery NAV comes from `state.machinery.machines[].resaleValueCents` (780–783); the `equipment` ledger account is not itself a NAV bucket, so the purchase debit and sale credit do not add a second value.
- `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` (552–619): `UNKNOWN_ID`; proceeds `round(capital × clamped condition / 100)`; `PRECONDITION_FAILED` when proceeds are zero (a fully worn asset must be serviced first); `cash` debit / `equipment` credit; removes the asset; on generator sale zeroes `generatorKw`, `generatorFuelL`, `autoTransfer`; reapplies the power availability bucket.
- `src/farmbench/tools/registry/operations.ts#sell_automation` (769–815) is the live handler; the earlier "no resale/liquidation path" finding (A-F3) is resolved and is not re-reported.
- Durability: `AutomationAssetState` carries `installedYearIndex`, `installedDay`, `conditionPct` and the optional `lastMaintenanceYearIndex` (automation-assets.ts lines 36–50); `assertLeverageState` validates them; `AutomationRuleState` persists in `state.automation` and is validated by `assertAutomation`.

## Entity-specific checks from the prompt

- Capital and maintenance appear once in equipment NAV and cash: capital appears once through the automation bucket; maintenance is an expense (cash debit to `utilities`), not capitalised into the asset value.
- Not double-counted with structure or power buckets: confirmed by the bucket seams above.
- A second season shows persisted condition, service due and rule binding: structurally yes; not runtime-probed, so not claimed.

## Findings

- No stage-specific finding beyond AF-L2 (last-run readout) and the economic findings. Resale and NAV are correctly wired.

Back to the [pack index](README.md).
