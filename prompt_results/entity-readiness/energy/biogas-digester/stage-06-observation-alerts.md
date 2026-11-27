# Stage 06 — Observation and alerts — biogas digester

Gate classification: **Partially functional (F-BG-01)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: status decision fields | `tools/registry/diversification.ts#get_enterprise_status:565-601` |
| source-verified: observation slice | `engine/observe-views.ts:1052-1060` |
| source-verified: enabling tools | `tools/registry/diversification.ts:596-599` |

## Full implementation trace

**Public read.** `get_enterprise_status`, `get_power_status`, `get_observation`.

**Status.** `digesterStatus` discloses head vs required head, shortfall, gateMet, flatRevenue, annual revenue, structure condition, settlementDueDay 365, lastSettledYearIndex and each digestate lot.

**Observation.** `energyExport` slice exposes metered kWh, tariff, credit and `enablingTool:"settle_power_export"`; `digesterAnnualRevenueCents` is mislabeled with the NAV delta (F-BG-01).

**Alerts.** Enabling tools `settle_biogas_revenue` / `apply_digestate` are named by status and rejection data; no hidden gate remains.

**Recovery.** Below 100 head the status shows `headShortfall` and `buy_livestock`; with no lot `apply_digestate` returns `INVENTORY_SHORT` and `settle_biogas_revenue`.

## Conclusion

Decision-critical state is disclosed; one mislabeled observation field is the only residual defect. Partially functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
