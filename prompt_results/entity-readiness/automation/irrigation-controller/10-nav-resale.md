# Stage 10: NAV, resale and repeatability

**Stage verdict: Fully functional (with a caveat)** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_automation` is registered (`operations`, phase `M/A/E`, hand-written schema with `assetId`); NAV is engine-internal. |
| Reachable | PASS | `sellAutomationAsset` is called by `sell_automation`; NAV reads the persisted asset list on every score. |
| Executed | PASS | `automationCapitalCents` prices each asset at `round(capitalCents * condition / 100)`; `assembleNav` applies the `automation` bucket. |
| Effective | PASS | Purchase: automation +capital, cash -capital => net 0. Sale: automation -proceeds, cash +proceeds => net 0. Maintenance: cash -90,000 with no asset offset => -90,000. |
| Observable and recoverable | PASS | `get_nav_breakdown` publishes the bucket (`observability.ts` reads `nav.automationAssets`); `sell_automation` reports proceeds, condition and capital. |
| Settled and durable | PASS | The bucket appears once in `NavBreakdown`; holding factor 1, forced-liquidation factor 0.6. The asset list persists across the year boundary. |
| Repeatable and economical | N/A | Stage 12. |

## Trace

1. **NAV sum.** `src/farmbench/engine/scoring.ts#automationCapitalCents` reduces `extendedSystems.automationAssets.assets` with the profile capital and clamped condition. `collectRawSums` assigns it to `automation`; `assembleNav` applies the `automation` haircut and adds it to `total` exactly once.
2. **Basis labels.** `NAV_BUCKET_BASES.automationAssets = 'basis'`; `NAV_BUCKET_PRODUCERS.automationAssets` names `extendedSystems.automationAssets.assets (installed automation)`.
3. **No double count.** The bucket is separate from `machinery` (state.machinery), `structures` (state.structures) and the ledger `equipment` account. The power capacity installed by the generator is not a second NAV asset; the optional `powerContinuityCents` is a *write-down* of the automation capital, not an addition.
4. **Forced basis.** `FORCED_LIQUIDATION_HAIRCUTS.automation = 0.6` (holding 1). A `0.6` factor is the retained value, i.e. a 40% discount, not a discount to subtract twice.
5. **Resale.** `sellAutomationAsset` prices `round(profile.capitalCents * condition / 100)`, posts `cash` debit / `equipment` credit, removes the asset, and for `generator_auto_transfer` also clears `generatorKw`, `generatorFuelL`, `autoTransfer` before re-applying the power availability bucket. `PRECONDITION_FAILED` at zero proceeds.
6. **Repeatability.** Condition, rule binding and `lastMaintenanceYearIndex` live on `FarmState`; a second season sees the same condition and rules. The annual maintenance stamp is year-indexed, so it bills once per new year. `assertStateInvariants` revalidates the asset list on every Night close.
7. **Caveat.** Purchase, service and sale post to the shared `equipment` ledger account without a matching write-off, so that account's balance drifts from the automation asset value; `postTaxDepreciationNight` reads that balance as its depreciation cap (IC-L3).

## Entity-specific checks from the prompt

- Capital and maintenance appear once in equipment NAV and cash: NAV yes (automation bucket); maintenance is an expense (utilities/cash) with no NAV asset offset.
- Not double-counted with structure or power buckets: yes by source inspection.
- A second season shows persisted condition, service due and rule binding: structurally yes (state persists); not runtime-probed.

## Findings

- **IC-L3** - residual `equipment` basis after automation sale/service feeds the tax depreciation cap.
- **IC-L5** - residual-labour upkeep debits the `custom_work` income account instead of an expense.
