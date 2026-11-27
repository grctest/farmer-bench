# Stage 6: Cost settlement

Reconcile crew bookings, contractor expenses, scheduler fuel/wear, repair/downtime and harvested value to one ledger and NAV without duplicate charges.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`settleDueContractorBookings` (coop-system.ts:886 → labor-system.ts:702), `machineFuelBurnL` (machinery.ts:1280 → machinery-system.ts:347), `applyMachineWear`.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | labor-system.ts:702 Night settlement | source-verified | Pass |
| Executed | machinery-system.ts:347 fuel; :368 wear | source-verified | Pass |
| Effective | bookCustomCrew immediate charge once | source-verified | Pass |
| Settled/durable | ledger balanced + NAV | source-verified | Pass source-side |
| Observable | finance report contractor expense | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** Engine-only stage reached through hire/booking and harvest work orders.
- **Registration and availability predicate:** No additional tool prerequisites.
- **Handler / dispatcher validation & normalization:** No handler in scope.
- **Engine mutation:** Scheduled contractor items settle at Night; fleet pass charges fuel/wear once.
- **Scheduler / Night caller:** `createSchedulerSystem` and `createMachinerySystem` run in canonical order.
- **Persisted state and invariants:** Ledger and work-order state validated.
- **Observation / alert / recovery:** Finance reports expose contractor expense.
- **Ledger / NAV settlement:** Immediate vs deferred costs separated; no duplicate charge.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
