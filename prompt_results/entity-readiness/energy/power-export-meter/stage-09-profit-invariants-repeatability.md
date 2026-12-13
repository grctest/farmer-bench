# Stage 9 - Profit, invariants and repeatability

**Verdict: Partially functional.**
**Evidence class: source-verified arithmetic; no runtime probe was performed.**

## Question

Can a fixed-seed export season be reconciled from metered kWh x 0.5 x 8c/kWh against posted cash, does a second year persist meter and settlement history, and is the power-continuity NAV bucket honestly treated?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Upstream generation | `kwhGenerated = round(capacity x PR x resource x condition)` (`diversified-enterprises.ts:894-906`). |
| Export share | `exportKwh = round(kwhGenerated x 0.5)` (`:909`). |
| Meter credit | `creditPowerExportMeter(exportKwh)` (`:1008-1011`; `power-system.ts:524-565`). |
| Cash | `creditCents = round(exportKwh x 8)` posted once (`power-system.ts:614`, `:705-718`). |
| Identity | Cash credit = meter kWh x tariff for whole-kWh meters, so `kwhGenerated x 0.5` reconciles to the export cash within one rounding cent per site. |
| Invariants | Meter fields non-negative; `lastExportSequence <= exportCreditSequence`; year/day stamped together (`invariants-extra.ts:351-391`). |
| Year boundary | Meter, `exportedKwh`, `exportCreditTotalCents`, stamps and sequence persist; a new year's once key allows a later settlement. |
| NAV | No bucket prices `exportMeterKwh`, `exportedKwh` or the credit history (`scoring.ts` has no meter reference). |
| `availabilityFactor` bucket | Opt-in producer (`applyPowerAvailabilityBucket`, only under `runConfig.enablePowerAvailabilityBucket`); default neutral. It is not credited to the meter. The prompt's "no producer" statement is stale documentation. |
| Exact symbols | `settleEnergyContracts`, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`, `computeNav`. |

## Reconciliation (arithmetic)

- 1 acre solar at the anchor mean: 14,892 kWh generated -> 7,446 kWh export -> 59,568c cash (plus the 59,568c contracted payment).
- A 10,000 kWh standing meter is a 80,000c receivable: `exportQuote.creditCents = 80,000`, posted cash on settlement = 80,000.
- A replay posts 0.

## What holds

- The meter-to-cash identity is exact and once-only.
- Sequence and stamp invariants hold across a tick and a year.
- Second-year history persists (`exportedKwh`, `exportCreditTotalCents`).

## Gaps

- **The receivable is invisible to NAV** (EN-PE-01): an unsettled meter is worth zero in both bases, so terminal scoring can understate the farm by `meterKwh x tariff`. Invariants do not require the meter to be settled before the horizon.
- **No settlement prompt/deadline** (EN-PE-02): a season can end with the meter standing.
- Economic viability is not applicable to the meter itself (no capital); the cash is a function of upstream generation.

## Finding links

EN-PE-01 (Medium), EN-PE-02 (Medium), EN-PE-06 (Low).
