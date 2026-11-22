# Stage 6 — Damage settlement

Is flood damage applied to equipment and cold stores and reflected in NAV? **No asset damage is applied at all.** The only flood-linked settlement is the incident cash posting — $90 if the agent pays for all three response actions, or a one-off $220 missed-deadline loss. Both touch the `cash` NAV bucket. No machinery condition, structure condition, cold-store integrity, or resale value changes because of a flood.

## What works

- Incident responses post balanced ledger entries to `repairs`/`cash` and recompute `finance.cashCents` (`src/farmbench/engine/emergency-response.ts:221-252`). The unmitigated-loss pass posts to `losses`/`cash` the same way (`:276-303`). [[lat.md/finance#Ledger]]
- `scoreFarmRun` / `computeDetailedNav` aggregate `state.finance.cashCents` as the `cash` NAV bucket and machinery/structures at their `resaleValueCents` (`src/farmbench/engine/scoring.ts:180-225`), so both incident cash flows do reach the terminal score and are reported by the dual-basis NAV. [[lat.md/scoring#NAV and outcomes]]
- Other hazards do settle asset damage, proving the plumbing exists: `createEventSystem` zeroes `machine.condition` on `breakdown` (`src/farmbench/engine/events.ts:181-185,211-217`) and reduces `structure.condition` by 25 per `fire` event (`:186-226`). [[lat.md/machinery-labor#Machinery wear]]
- The incident seam survives invariant checks (`assertIncidentState`, `src/farmbench/engine/state/invariants-extra.ts:1372-1392`), and `get_incident_status` reports `containmentPct` (`:83`) so the agent can audit whether response completed.

## What is broken or missing for an AI agent

- **F-02 (continued) — no asset-condition channel for flood.** `respondToIncident` writes only `ledger`, `finance.cashCents`, and `extendedSystems.incidents` (`emergency-response.ts:240-251`); `advanceIncidentsNight` writes only those same three (`:296-304`). Neither touches `state.machinery` or `state.structures`. Since `MachineState` has no location/exposure field (`src/farmbench/engine/state/land-state.ts:28-60`) and `StructureState` has no cold-store/flood-protection field (`src/farmbench/engine/state/storage-state.ts:9-24`), there is nothing for a flood to damage or protect. The persona's asset-protection edge has no settlement target.
- **Flood event settlement is notice-only.** In `createEventSystem`, only `fire` creates a repairs expense (`:148-170`); `flood` falls through to `events: [...state.events, ...triggered]` and a `EVENT_FLOOD` notice (`:210,227-245`). `EVENT_MAGNITUDES.flood` / `eventLossCents` are never applied to a flood (F-04). [[lat.md/events-markets#Event magnitude and breadth]]
- **No reconciliation or audit row.** There is no `floodLossCents` / `assetsProtected` / `floodDamage` field persisted or echoed in harvest/observation results, so the agent cannot verify that protection "worked" beyond watching cash. [[lat.md/compliance-trade#Records and logbooks]] describes the operations log as the place for such evidence, but `executeCommand` is intentionally unwired for dispatcher-driven work.
- **Magnitude mismatch.** `CALIBRATED_EXTREMES.major_flood` declares `lowlandYieldLoss: [1,1]` and `zeroTrafficabilityDays: [14,21]` (`src/farmbench/engine/calibrated-weather.ts:244-253`), but the live flood applies a flat 0.7 crop-quality factor for 12 ticks in `agronomy.ts` (~`:1005-1010`) — and the calibrated table is dead code (F-03).

## How to fix

1. Add an asset-damage seam: on flood onset, compute exposed machines/structures from a location/exposure field, apply condition and resale-value debits using `eventLossCents` with `EVENT_MAGNITUDES.flood`, and reduce or reverse that debit according to which playbook actions were completed (Stage 4 fix).
2. Make `advanceIncidentsNight` call the same damage function for still-exposed assets at each overdue Night, so escalation has a physical counterpart that flows into NAV's `machinery`/`structures` buckets.
3. Persist a bounded `floodSettlement` record (loss by asset, protected assets, cash posted) and surface it in `buildObservation` and `get_incident_status` as an auditable reconciliation.
4. Add a counterfactual test: identical seed, flood with vs without response, asserting lower machinery/structure NAV and lower cash in the neglected arm.

## Evidence

Source-verified: `emergency-response.ts:221-252,276-304`; `scoring.ts:180-225`; `events.ts:148-170,181-226,210,227-245`; `land-state.ts:28-60`; `storage-state.ts:9-24`; `events-breadth.ts:15-45,109-121`; `calibrated-weather.ts:244-253`; `agronomy.ts:1005-1010`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
