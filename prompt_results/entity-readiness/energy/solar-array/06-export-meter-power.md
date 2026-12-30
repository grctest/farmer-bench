# 06 — Export meter and power

## Scope

Verify `ENERGY_GRID_EXPORT_SHARE = 0.5`, `creditPowerExportMeter`,
`powerExportQuoteCents`, `settlePowerExport` and `sell_power_export` post the
same metered truth, that the payable/receivable books once, and that a caller
cannot override the export share or price.

## Public surface

| Tool / action | Domain | Phase | Schema | Registration | Availability |
|---|---|---|---|---|---|
| `sell_power_export` | markets | M/A/E | generated; `priceCents`, `tariffCentsPerKwh`, `exportKwh` echoed in `ignoredArgs` | `diversification.ts:337` (order 132.4) | always on |
| `settle_power_export` | markets | M/A/E | generated; documented alias of `sell_power_export`, same handler (`alias: true`) | `diversification.ts:349` (order 132.5) | always on |
| `get_power_status` | operations | `*` | hand-written with `generatedKwh` | `operations.ts:1045` | always on |

## Complete trace

| Link | Symbol / location | Evidence |
|---|---|---|
| Export share | `ENERGY_GRID_EXPORT_SHARE = 0.5` (`diversified-enterprises.ts:312`) | source-verified |
| Share applied | `exportKwh = round(kwhGenerated × 0.5)`; `contractedKwh = max(0, kwhGenerated − exportKwh)` (`:1164-1166`) | source-verified |
| Meter credit | `settleEnergyContracts` returns `creditPowerExportMeter(settledState, exportKwh)` (`:1267-1269`) | source-verified |
| Meter writer | `creditPowerExportMeter` adds `exportMeterKwh` and bumps `exportCreditSequence`, refuses when grid is down (`power-system.ts:623-668`) | source-verified |
| Quote | `powerExportQuoteCents` reads `exportMeterKwh`, applies catalog export tariff (`POWER_EXPORT_CENTS_PER_KWH = 8`), returns 0 credit when grid down (`power-system.ts:700-728`) | source-verified |
| Settlement | `settlePowerExport` posts `cash` debit / `other_income` credit under `powerExportSettlementOnceKey(yearIndex, creditSequence)`; refuses `GRID_DOWN`, `ALREADY_SETTLED`, `NO_POWER_EXPORT` (`power-system.ts:741-860`) | source-verified |
| Handler | `settlePowerExportTool` quotes → lien block → `settlePowerExport` → echoes quote + `ignoredArgs` (`diversification.ts:126-171`) | source-verified |
| Caller-proof | input keys `priceCents`, `tariffCentsPerKwh`, `exportKwh` are never read for pricing/quantity; only echoed | source-verified |
| Lien gate | `powerExportLienBlock` checks `lienSaleGuard` for each energy site id (the meter itself is not pledgable) (`diversification.ts:84-105`) | source-verified |
| Persisted | `power.exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay`, `exportCreditSequence`, `lastExportSequence` (`power-system.ts:34-56`) | source-verified |
| Night caller | `settleEnergyAtYearEndNight` calls `settlePowerExport` after the contract credit, so a manual settlement's meter is cleared the same night (`systems.ts:177-190`) | source-verified |
| NAV receivable | `computeNav` adds `powerExportQuoteCents(state).creditCents` to receivables — an unsettled meter is not lost (`scoring.ts:906-910`) | source-verified |
| Observation | `buildObservation.energyExport` exposes meter kWh, tariff, credit, `exportSharePct` and `enablingTool: 'settle_power_export'` (`observe-views.ts:2634-2678`); `get_power_status.exportQuote` | source-verified |
| Invariants | `assertStateInvariants` bounds power seam; `lastExportYearIndex` / sequence counters are integers | source-verified |

## Book-once reasoning

The export meter settles at most once per meter credit: the once key includes
the monotonic `exportCreditSequence`, and `settlePowerExport` also compares
`lastExportSequence >= creditSequence` in the same year, returning
`ALREADY_SETTLED` for a repeat. The `settle_power_export` registry row shares the
same handler and the same once key, so calling both names cannot post twice.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 50% of metered generation becomes export; the other 50% is contracted | source-verified | `diversified-enterprises.ts:312`, `:1164-1166` |
| Meter credit, quote and settlement all read persisted meter state | source-verified | `power-system.ts:623-760` |
| Export cash posts once under a sequence-scoped once key | source-verified | `power-system.ts:741-820` |
| Caller cannot override share, kWh or price | source-verified | `diversification.ts:126-171` |
| Unsettled meter is carried as a NAV receivable | source-verified | `scoring.ts:906-910` |
| Year-end Night settles the export meter | source-verified | `systems.ts:177-190` |
| Observation names the enabling tool and share | source-verified | `observe-views.ts:2634-2678` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **export meter, quote, settlement, once-key and accrual present**; no
  finding against this stage (the `settle_power_export` second registry entry is
  a documented alias sharing one handler, not a double posting)
