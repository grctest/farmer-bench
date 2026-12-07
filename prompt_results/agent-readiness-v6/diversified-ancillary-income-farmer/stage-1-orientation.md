# Stage 1 — Orientation

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`.

## Evidence matrix

| Concern | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Offerings | `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` (line 33) | source-verified | Published seasons, head caps, prices, labour. |
| Decommission liability | `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents` (lines 402-416) | source-verified | Sum over live energy sites + digesters. |
| Power quote | `src/farmbench/engine/power-system.ts#powerExportQuoteCents` (line 575) | source-verified | Meter-derived kWh/tariff. |
| Non-crop policies | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`get_non_crop_insurance`, order 32) | source-verified | Read-only policy view. |
| Obligations | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | source-verified | Payable wall from state. |
| Profit levers | `src/farmbench/engine/profit-opportunities.ts` (line 639 reads energySites) | source-verified | Levers reflect current sites. |

## Trace

- Read-only tools; no caller-authoritative economics.
- Registration: one entry each.
- Engine mutation: none.
- Observation: `buildObservation` reports `energySites`, digesters, offerings and
  decommission liability (observe.ts:3438).
- Ledger/NAV: read-only projection.

## Verdict

**Fully functional (source-supported).** The agent can inspect offerings, sites,
policies, capital needs and decommission liabilities before investing. Runtime not re-probed.
