# Stage 8 — Evidence and settlement: is a fixed-seed 365-day year observable, or cosmetic?

**Verdict: PARTIAL.** The committed artifact proves a full 365-day year settles; it does not expose
a binding-specific observable. No dispatcher probe was re-run (operator constraint).

## Works (static evidence)

- `docs/reference/scripted-year-baseline.json` (**committed-artifact**) records a 365-day
  `scripted_farm_year` run for seeds `['1','2','3']`. For seed `1` it pins
  `finalHash 362bcd64…`, `openingNavCents 35110638`, `terminalNavCents 12064668`,
  `profitCents -23045970`, `profitable: false`. `runner/scripted.ts#runScriptedFarmYear` (`:648-649`)
  drives one year through public tools; `lat.md/runner-scripts.md#Scripted farm driver` explains the
  drying/delivery path.
- Settlement is real and once-keyed: `scheduler/index.ts#createSchedulerSystem` calls
  `recordCompletedWorkOrder` for completed orders (`:2538-2541`) and posts fuel/wear through
  `postWorkOrderCosts` (`:2570`); a terminal-order settlement fault is recorded as
  `settlementFailedReason` plus one deduplicated `CROP_SETTLEMENT_FAILED` notice
  (`lat.md/finance-night.md#Night and work-order wiring`).
- Reading back is live: `registry/observe.ts#get_work_orders` (`:447-470`) returns raw work orders
  (status, machine/operator, `effectData.seedSettled`); `buildObservation` publishes `workOrders`,
  `capacity`, `cancelledWorkOrders`/`failedWorkOrders` (`observe.ts:1949-2180`, `:3431`, `:4375-4388`);
  replay/timeline expose committed frames (`lat.md/cli-and-operations.md#Replay and reporting`).
- The once-only seed consumption seam is validated by the invariant hub
  (`state/invariants-extra.ts:2758-2764`).

## Broken / missing for an AI agent

- The committed 365-day artifact has **no binding counters** (no `bound`/`settled`/`skipped`/
  `seedStranded` counts). A reviewer cannot tell from it whether each order bound a slot or only
  queued; the final hash and NAV are the only signals. Binding correctness is therefore only
  inferable from source, not from the season evidence.
- `Observation.capacity` is gross (`observe-views.ts:5325-5336`) and `capacityTruthView.dispatchSlots`
  is unwired (F3), so the per-round view cannot show whether a slot was actually consumed.
- Cancelling a bound order strands seed (F1) with no notice, alert or ledger reversal; the agent has
  no observable signal that its seed was lost except a manual inventory diff.

## Fix

Add a bounded per-day binding summary to the observation and to the scripted-year artifact:
`ordersBound`, `ordersQueuedByReason`, `ordersSettled`, `seedLotsConsumed`, `seedStrandedOnCancel`.
Emit a `SEED_STRANDED_ON_CANCEL` notice with `enablingTool: order_input` from the cancel path until
F1 is fixed. A fixed-seed `--seed 1` dispatcher probe should then be run by the operator to confirm
the counters; this audit did not re-probe.
