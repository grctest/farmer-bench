# Gate 08 — Valued and refused correctly

Asset and dependent-product outlets consume the same persisted condition/safety truth,
except flood-damaged output and generator-spill effects which have no traced gate.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Automation resale, energy disposal and power-export sales settle from engine state | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/tools/registry/diversification.ts#sell_power_export` |
| Registration/availability predicate | Backup-sizing check gates automation use on rated power, not caller claims | `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup`, `src/farmbench/engine/automation-profiles.ts#AUTOMATION_POWER_KW` |
| Handler | Disposal nets decommission liability against proceeds | `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents`, `#diversifiedDecommissionLiabilityCents` |
| Engine mutation | Failed/leased/lien-encumbered states travel with the asset to sale time | `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState` |
| Scheduler/Night caller | Energy settlement at day 365 on metered season output | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_SETTLEMENT_DAYS`, `#settleEnergyContracts` |
| Persisted state | Condition, liability and sensor residual persist to valuation | `src/farmbench/engine/info-sensors.ts#sensorResidualCents`, `src/farmbench/engine/scoring.ts#computeNav` |
| Observation/alert | Predation and hygiene consequences visible before livestock sale decisions | `src/farmbench/engine/predation.ts#predationAlerts`, `#checkBarnHygiene` |
| Recovery action | Repair-to-100 cannot erase liability or failed-history stamps where retained | `src/farmbench/engine/infrastructure-assets.ts#lastConstructWorkOrderId` |
| Buyer/disposal gate | Digester disposal nets flat revenue against capital and liability | `src/farmbench/engine/diversified-enterprises.ts#buildDigester`, `#settleBiogasRevenue`, `#digesterNavDeltaCents` |
| Ledger/NAV settlement | Forced-liquidation NAV reported separately from holding NAV | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Flood-output refusal | MISSING — same-gate refusal for flood-damaged/unsafe output at every outlet not traced | MISSING |

Verdict: Partially functional
Evidence class: source-verified
