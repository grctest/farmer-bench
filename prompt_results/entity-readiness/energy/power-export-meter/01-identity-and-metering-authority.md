# Stage 1 — Identity and metering authority

**Verdict: Fully functional.**

The entity is a **state-owned financial meter**, not a purchasable asset and not a converted field. There is no `power export` technology: `ENERGY_TECHNOLOGIES` is exactly `['solar','wind']`. The meter's identity, tariff constants, crediting helper, quote authority and settlement helper all exist in current source, and the authoritative balance is exposed to the agent through `get_power_status` (and the observation slice).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Status |
|---|---|---|---|
| No power-export field conversion / purchasable meter | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES` = `['solar','wind'] as const` | source-verified | Confirmed |
| Export tariff 8¢/kWh | `src/farmbench/engine/power-system.ts#POWER_EXPORT_CENTS_PER_KWH = 8` | source-verified | Confirmed |
| Buy tariff 8¢/kWh | `src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH = 8` | source-verified | Confirmed |
| 50% grid-export share | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE = 0.5` | source-verified | Confirmed |
| Meter state fields | `src/farmbench/engine/power-system.ts#PowerState` (`exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay`, `exportCreditSequence`, `lastExportSequence`) | source-verified | Confirmed |
| Meter credit helper | `src/farmbench/engine/power-system.ts#creditPowerExportMeter` | source-verified | Confirmed |
| Quote authority | `src/farmbench/engine/power-system.ts#powerExportQuoteCents` | source-verified | Confirmed |
| Settlement helper | `src/farmbench/engine/power-system.ts#settlePowerExport` | source-verified | Confirmed |
| Meter visible to agent | `get_power_status` data `power`, `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` (`src/farmbench/tools/registry/operations.ts` L1006–1031) | source-verified | Confirmed |
| Meter visible in observation | `src/farmbench/engine/observe-views.ts` L1790–1801 `slices.energyExport` | source-verified | Confirmed |
| Enterprise status exposes site share | `get_enterprise_status` `energySiteStatus[].gridExportShare` (`src/farmbench/tools/registry/diversification.ts` L495) | source-verified | Confirmed (site share, not live meter balance) |

## End-to-end trace

- **Public tool / action / schema.** `get_power_status` (`domain: operations`, `action: get_power_status`, `phase: '*'`); its `inputSchema` is `schemaWithExtraArgs('get_power_status','operations',{generatedKwh:{type:'number',minimum:0}})` (L982–984). `get_enterprise_status` (`domain: markets`, `phase: '*'`, generated read schema). The mutation tools `sell_power_export` / `settle_power_export` are covered in stages 3–5.
- **Registration / availability predicate.** Both status tools are full entries in `TOOL_REGISTRY` (built in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` L844–905), admitted by `isAgentAdmitted`, and visible in every phase via `availableToolsForState` (`registry.ts` L1054–1088) because their phase is `'*'`. No duplicate name: `TOOL_BY_NAME` throws on duplicates at construction (L907–917).
- **Handler.** `get_power_status.invoke` reads `state.extendedSystems?.power`, computes `powerAvailable(state)`, `lowGeneratorReserveAlert(state)`, `powerExportQuoteCents(state)`, and publishes the published constants (operations.ts L985–1040). It performs no mutation.
- **Engine mutation.** None in this stage; identity is read-only. The meter is mutated only by `creditPowerExportMeter` (stage 2) and `settlePowerExport` (stage 4).
- **Scheduler / Night caller.** N/A for identity.
- **Persisted state / invariants.** `PowerState` meter fields are validated in `src/farmbench/engine/state/invariants-extra.ts` L367–407 (finite/non-negative kWh and cents, safe-integer stamps, `lastExportSequence ≤ exportCreditSequence`).
- **Observation / alert.** `slices.energyExport` carries `exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`, `enablingTool: 'settle_power_export'` when a positive balance or digester exists (`observe-views.ts` L1790–1801).
- **Ledger / NAV settlement.** No posting in this stage. The meter is state-only until stage 4; NAV does not read `exportMeterKwh` (`scoring.ts`), a gap recorded in stage 9 and in `findings-and-fixes.md`.
- **Evidence class:** all source-verified.

## Reality walk

- **Present?** Yes. Every named constant and helper exists with the advertised values and reads from state.
- **Reachable?** Yes. `get_power_status` is provider-visible in all phases and needs no prerequisites.
- **Consequential?** Yes. The same `powerExportQuoteCents` authority is reused by the status tool, observation and the settlement handlers, so there is a single price/meter source.
- **Field-conversion claim:** withdrawn and source-confirmed — no purchasable meter asset and no `power export` entry in `ENERGY_TECHNOLOGIES`. Nothing to fix.

Back to the [pack index](README.md).
