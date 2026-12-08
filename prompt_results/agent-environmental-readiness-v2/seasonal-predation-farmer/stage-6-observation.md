# Stage 6 — Observation

Do risk bands, introductions and hygiene alerts surface before losses land?

## What works

- **Forward risk is available on demand.** `manage_predation action: 'risk'` returns the modelled band with `daysToPeak`, controls and carcass counts (stage 1).
- **Hygiene and status are readable.** `action: 'status'` returns bedding, pests, last hygiene day and alerts from `predationAlerts`.
- **Losses are announced.** Each event emits a `PREDATION_EVENT` notice with the predator label and kind, and dead-stock breaches emit `DEAD_STOCK_OVERDUE`.
- **Alerts carry enabling tools.** `predationAlerts` supplies `enablingTool: 'manage_predation'` and the overdue gate names the disposal action (`src/farmbench/engine/predation.ts#predationAlerts`, `#deadStockDisposalGate`).

## What is broken or missing for an AI agent

- **Observation risk band is retrospective.** As in stage 1, `predationRiskBand` counts past events, so it is silent before the first loss and lags the actual seasonal exposure. The forward view lives only in the tool payload. (Medium.)
  - **Enhancement pass (corrected):** no longer true for the herd observation. `src/farmbench/engine/observe-views.ts:2657-2669` now bands on the modelled `nightlyRiskPct` from `predationRiskView`. The retrospective band remains only in the `manage_livestock` herd-status readout (`src/farmbench/tools/registry/foundation.ts:638-643`).
- **Realised loss is not attributed.** Events record `head` and `kind` but the observation does not report the head lost or the value lost this season, so the agent cannot see the cost of inaction without diffing herd head itself. (Medium.)
- **Introductions and hygiene alerts are not unified** into the observation alert stream with the predator band; an agent must join several payloads.
- **`daysToPeak` can be negative** after the peak (stage 2), which reads as "peak passed yesterday" forever rather than "next peak in N days".

## Key references

- `lat.md/livestock-systems.md`, `lat.md/tool-domains.md`
- `src/farmbench/engine/predation.ts#predationAlerts`, `#predationRiskView`
- `src/farmbench/tools/registry/foundation.ts` (`predationRiskBand`)
