# Stage 07 — Observation and alerts — power export meter

Gate classification: **Partially functional** (F-PE-01, F-PE-02).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `get_power_status` publishes raw power, availability, generator fields, reserve alert, surplus | `tools/registry/operations.ts:1023-1045` |
| source-verified: tariff/share/due day absent from `get_power_status` | `tools/registry/operations.ts:996-1045` |
| source-verified: `energySiteStatus` publishes share, floor and due day | `tools/registry/diversification.ts:558-562` |
| source-verified: `energyExport` slice publishes kWh, tariff, credit but mislabels digester revenue | `engine/observe-views.ts:1063-1071` |

## Full implementation trace

**Public tool/action.** `get_power_status`, `get_enterprise_status` and `get_observation`.

**Registration/availability.** All read-only, provider-visible.

**Handler → engine mutation.** `get_power_status` reads `extendedSystems.power` and availability but does not call `powerExportQuoteCents` or read `ENERGY_GRID_EXPORT_SHARE`, so an agent starting from that tool cannot see the tariff/credit/share (F-PE-02). `get_observation.energyExport` does publish `exportMeterKwh`, `tariffCentsPerKwh` and `creditCents`, but sets `digesterAnnualRevenueCents` to the 200,000¢ NAV delta (F-PE-01, shared with the digester audit). `get_enterprise_status.energySiteStatus` correctly publishes `contractedFloorShare`, `gridExportShare` and `settlementDueDay:365`.

**Scheduler/Night.** Read-only rebuild from state each call; no stale disclosure claimed.

**Persisted state/invariants.** No mutation.

**Observation/alert.** Rejections (`NO_POWER_EXPORT`, `GRID_DOWN`, `SALE_REQUIRES_LIEN_RELEASE`) carry enabling tools; the hidden tariff in `get_power_status` is material agent friction.

**Ledger/NAV/settlement.** Disclosure defects only; no extra posting path.

## Conclusion

Status and observation disclose the meter but not all price/gate fields from a single surface, and one field is mislabeled. Partially functional. Evidence class: **source-verified**; no dispatcher probe.
