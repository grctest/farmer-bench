# Stage 7 - Observation and alerts

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the status tools and observation disclose the metered kWh, export share, price, receivable and settlement due date, and are alerts raised?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| `get_power_status` | `power` (contains `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay`, `exportCreditSequence`, `lastExportSequence`), `available`, generator fields, `lowReserveAlert`, `exportQuote` (kWh, tariff, buy, credit), `gridExportShare`, `settlementDueDay`, `lastExportDay`, `enablingTool: settle_power_export` (`operations.ts:907-942`). |
| `get_enterprise_status` | Per-site rows expose floor/export share, due day and enabling tool (`diversification.ts:476-504`). |
| `buildObservation` | `energyExport` sales slice only when `exportMeterKwh > 0` (or the dead digester disjunct), with meter kWh, tariff, credit and enabling tool (`observe-views.ts:1346-1357`; type `observe.ts:2069`). |
| Power alerts | `lowGeneratorReserveAlert` for backup fuel (`power-system.ts:816-839`); no export-balance or settlement-deadline alert. |
| Settlement due date | `settlementDueDay: 365` is a constant label; nothing enforces or warns at that date. |

## Trace

1. The meter balance and its quote are visible on demand through `get_power_status`.
2. The observation slice appears once the meter is positive, so the balance is not hidden from the observation stream.
3. No notice is emitted for a positive balance or for an approaching year end; the due day is descriptive only.
4. `get_power_status` publishes `lastExportDay` without the year, so a second-year read cannot be placed in time from that field alone (the full power record does carry `lastExportYearIndex`).

## What holds

- Meter kWh, share, price and quoted receivable are disclosed from state.
- The observation slice names the enabling tool.
- No fabricated values.

## Gaps

- **No settlement prompt/deadline** (EN-PE-02).
- **Receivable not in NAV** (EN-PE-01) - observation shows it, scoring ignores it.
- Quote published while unsettleable (EN-PE-03).
- `lastExportDay` lacks its year in the flattened status; alias advertised instead of the canonical tool (EN-PE-05).

## Finding links

EN-PE-01 (Medium), EN-PE-02 (Medium), EN-PE-03 (Low), EN-PE-05 (Low).
