# Stage 1 - Orientation: herd size, power, digester status and revenue terms

## Intended

An agent should be able to see whether a digester exists, how much herd feedstock it has, whether power is up, and what revenue/coproduct terms apply before committing $20,000.

## Source

- Herd size: the livestock observation (and `state.livestock` head sums) is part of `buildObservation` (`observe.ts#buildObservation`).
- Power: `observation.infrastructure.power` (`observe.ts:2656`) with `gridUp`, `outageDaysRemaining`, `generatorFuelL`; outage alert `power:outage` (`observe-alerts.ts:3026`).
- Digester: `observation.diversified.digesters` is only a **count** (`observe.ts:2553`, projected at `:3892`).
- Revenue terms: `observation.sales.energyExport.digesterAnnualRevenueCents` is emitted only when `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0` (`observe-views.ts:1346-1360`). `digesterNavDeltaCents()` is exactly `1,000,000 + 1,200,000 - 2,000,000 - 200,000 = 0` (`diversified-enterprises.ts:1035-1042`), so a digester-only farm never gets this slice. The full status is in `get_enterprise_status` (`digesterStatus`, `diversification.ts:~500-560`): installed, herd head, required head, gateMet, flatRevenue, annualRevenue, decommission liability, condition, settlementDueDay, lastSettledYearIndex, digestate lots, enablingTool.

## Assessment

Partial. An agent can discover the digester count and power state in the observation, but the revenue terms, gate status and digestate position require calling `get_enterprise_status`. That is an acceptable read tool, but the default observation does not surface the opportunity terms the way `sales.energyExport` does for energy sites. Low finding F5.

Runtime: not re-probed.
