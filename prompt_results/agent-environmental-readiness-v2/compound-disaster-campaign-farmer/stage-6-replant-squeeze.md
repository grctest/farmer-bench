# Stage 6 — Replant squeeze (compound-disaster-campaign farmer)

**Stage question:** does the final squeeze leave a real, time-bounded replant decision with yield consequences?

Verdict: **Partially functional.** A deadline and economics helper exist, but the campaign's `replant_squeeze` step does not itself create a low-population stand or a forced replant window.

## What works

- `INCIDENT_PLAYBOOKS.replant_squeeze` (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS:126-143`) has `deadlineDays: 3`, `lossPerDayCents: 10_000`, and actions `get_replant_advice` / `order_seed` / `replant_field`. `openIncident` publishes the absolute deadline (`emergency-response.ts:310`), `advanceIncidentsNight`posts loss after it (`:412-467`).
- The economics are real and live: `src/farmbench/engine/timing-curves.ts#replantTriggered:410` and `#replantEconomics:620` are used by `src/farmbench/engine/crop-zones.ts:672,1310` and `src/farmbench/tools/registry-work-order-planting.ts:289`; `observability.ts#get_replant_advice:1261-1290` exposes them, and `observe-alerts.ts:815-825` emits `enablingTool: 'get_replant_advice'` when a stand is below replant population or crusting cost is high.
- Applied replant factors reach crop quality/yield via the timing curves, so a *genuinely* replanted stand has yield consequences.

## What is broken / missing

1. **No causal link from the squeeze event to stand damage (High).** The campaign step `replant_squeeze` is mapped to an `EventState` (`events.ts#createEventSystem:315-346`) but no code reads that event to create a thinned stand or set a closing replant window. The `replant_field` playbook action is a ledger label (Stage 5). Therefore a campaign-driven squeeze does not, by itself, present a yield-relevant replant choice.
2. **Economics advisory-only for the campaign (Medium-High).** `get_replant_advice` reads stand population from state; if the campaign did not thin the stand, it reports no trigger and the agent has no decision to make.
3. **Squeeze deadline vs. crop calendar (Medium).** The driver arms `hail_replant_squeeze` at day 90 (`lifecycle-drivers.ts:693`); the squeeze step is at offset 2 (day 92) with a 3-day incident deadline, which may fall outside the crop's actual replant window — no calendaring reconciles them.

## How to fix

- On a `replant_squeeze` campaign step, apply `crustingEmergenceLossFraction`/`replantTriggered` to affected field stands (or create a thinned stand) so `get_replant_advice` reports a real decision; drive the incident deadline from the crop's remaining planting window.
- Make `replant_field` (playbook) create the replant work order through `registry-work-order-planting.ts`, so yield settles through the normal path.
- Add a two-arm seeded test: squeeze response vs. ignored squeeze, asserting different harvested yield/NAV.

Cross-refs: [[lat.md/crops#Planting timing and weather losses]], [[lat.md/runner-scripts#Emergency response playbooks]], [[lat.md/scheduler#Work orders]].
