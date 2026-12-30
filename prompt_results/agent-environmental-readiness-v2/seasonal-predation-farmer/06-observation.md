# 06 — Observation

Stage 6: do risk bands, introductions and hygiene alerts surface before losses land?

## What exists and works

- **Herd block fields (registered herds).** `get_observation` publishes `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak` and `historicalEvents` on each herd (`src/farmbench/engine/observe-views.ts`, lines ~6546–6555). `get_herd_status` publishes only `predationRiskBand`.
- **Risk tool.** `manage_predation action=risk` returns the full `PredationRiskView`: predator, nightly percent, band, peak day, days to peak, controls with efficacy, guardian walk efficacy, uncollected carcasses, before/after protection effect, pasture reserve and the recovery step list.
- **Recovery path.** `predationRecoveryPath` lists disposal, protection, guardian, clean-barn, treat-injuries, restock (paid, `freeRestock: false`) and review-risk steps.
- **Alerts before loss.** `predationAlerts` (`src/farmbench/engine/predation.ts`) emits bedding-low (<60), pest-high (>=5), hygiene-overdue (>14 days after a round), dead-stock countdown, and kill/injury alerts with `requires` hints; the alerts merge into `buildObservation` (`observe-views.ts`, line ~7629).
- **Event warnings.** `stagedEventNotices` gives `EVENT_WATCH`/`EVENT_WARNING` 7 days (or 25% of duration) of lead time for catalog events including `fox_raid` and `wildlife` (`src/farmbench/engine/events.ts`).
- **Unexpected but real:** hygiene also surfaces indirectly through the mastitis pressure path (see 04-housing-hygiene).

## What is broken or missing

1. **Two contradictory predation risk bands.** (Medium)
   - `get_observation` and `manage_predation action=risk` use the probability band (`predationRiskView` → `predationRiskBand`).
   - `get_herd_status` uses a *history-count* band (`events.length >= 3` → high, `>=1` → medium, else low) on the same field name (`src/farmbench/tools/registry/foundation.ts` ~723–729).
   - Probe P10 (day 177, seed 1): observation `'high'`, risk tool `'high'` (2.5%), `get_herd_status` `'low'`. Any planning agent that reads `get_herd_status` will under-react at peak season and over-react after stale events.
   - **Fix:** one band authority. Have `get_herd_status` call the same `predationRiskBand(predationRisk(...))` helper; keep `historicalEvents` separately.

2. **The read-time risk band is not the Night draw's band.** Probe P6: 76/365 days disagree because `predationRisk` folds `clock.phase` and the caller's `clock.day` into the draw coordinate while the Night pass runs on the next morning's clock (see 02-seasonal-risk and 05-nightly-losses). The agent can be told `'medium'` while the night settles at `'low'` (e.g. day 60 read `fox 1.17% medium` vs night `feral_dog 0.9% low`).
   - **Fix:** freeze the seasonal draw coordinate to a single night/day and expose the same value the settlement uses.

3. **Realized predation loss is not attributed in observation.** `predationLossCents` and `realizedLossCents` are persisted on `HerdState` (`livestock-tick.ts` ~1804) but never published by `buildObservation` or `get_herd_status`. The only attribution is the `HERD_ATTRITION` notice string; there is no per-herd field or event-aggregated money figure. `observe-alerts.ts` maps `HERD_ATTRITION` to `manage_livestock` (line ~5698) instead of `manage_predation`.
   - **Fix:** add `predationLossCents`, `realizedLossCents`, `lastKillDay` and a rolling loss window to the herd observation and status payload; map the notice to the correct enabling tool.

4. **The seasonal risk band is not an alert.** `predationAlerts` never looks at `riskBand`. An agent that only reads alerts (the normal pattern) sees no medium/high risk warning until a kill lands or bedding falls below 60 (~20 nights). The observation field is only present after `manage_predation action=register`.
   - **Fix:** emit a low/medium alert from `predationAlerts` when `predationRiskBand(...) !== 'low'`, including `predatorId`, `nightlyRiskPct`, `daysToPeak` and `enablingTool: 'manage_predation action=risk'`.

5. **Event warnings point at a read-only tool and the historic event alert never expires.**
   - `EVENT_SYSTEM_TOOL_BY_AFFECTED_SYSTEM.livestock = 'get_herd_status'` (`events.ts` ~line 108), so a `fox_raid` warning tells the agent to call a status reader. Actionable hints should be `move_herd` / `manage_predation` / `manage_livestock action=microclimate predatorProofed:true`.
   - `predationAlerts` scans `current.events.slice(-3)`; a kill from day 10 keeps emitting `predation:kill:<id>` forever.
   - **Fix:** per-event enabling hints, and window alerts by event age.

6. **The introduction multiplier is invisible.** The agent cannot see what its hygiene is doing to disease introduction; only the raw bedding/pest counters are published.
   - **Fix:** add `introductionMultiplier` and `diseaseAnnualRiskPct` to the observation herd block as advisory fields.

## Evidence

- `source-verified`: `observe.ts` herd fields, `observe-views.ts` `projectHerdBlocks` and `predationAlerts` merge, `foundation.ts` `predationRiskBand`, `predation.ts#predationAlerts`, `events.ts#stagedEventNotices`.
- `runtime-probed`: P1 (fields absent before registration), P4 (pre-loss bedding/pest alerts, clearing after hygiene), P6 (band mismatch), P10 (contradictory bands).
