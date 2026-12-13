# Stage 1 - Orientation

Verdict: **works**. Dated records, expiry dates and enabling refresh tools are surfaced in observation and status reads.

## What the stage promises

`buildObservation` and the info reads should surface dated records, expiry dates
and enabling refresh tools.

## What the code does

- `src/farmbench/engine/observe.ts#buildObservation` publishes retained advice
  reads with `expiresAt`, age and confidence label (3471-3508) and pending
  advice with `dueAt` (3509-3522), under `enablingTool: 'get_advice'` (3523).
- Advice alerts are aggregated into the observation alerts:
  - pre-expiry via `adviceAlerts` (`src/farmbench/engine/observe-alerts.ts:2843-2866`),
  - post-expiry via the first expired retained read (2823-2843), which names
    `get_advice`.
- Imagery alerts are aggregated at
  `src/farmbench/engine/observe-views.ts:4404` (`...imageryAlerts(state)`).
- Status tools: `get_imagery_status` (`src/farmbench/tools/registry/imagery.ts:72-103`)
  reports each order with `expiresAt`, `daysToExpiry`, `fresh`, `advice`, plus
  `stale` count and `enablingTool: 'order_imagery'`. `get_advice` reports
  `alerts`, `adviceReads` and `expiresAt` (info-advice.ts:399-431, 762-765).

## What works

- Both stale-item families are dated in the agent's view and name a refresh
  tool (`get_advice`, `order_imagery`).
- Advice reads are labelled as advisory projection in the observation, so they
  are not mistaken for settlement inputs.

## Notes

- The `get_advice` tool's own `alerts` field contains only pre-expiry alerts;
  the expired-read alert lives in `buildObservation` (finding ST-02).
- Runtime: **not re-probed**.
