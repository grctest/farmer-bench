# Stage 7 - Throughput check: do more orders actually dispatch after a purchase?

## Design intent

The purchase should not merely enlarge a displayed number: more work orders
should dispatch and settle in the same fixed-seed window.

## What the code does

- Dispatch binds at most `availableSlots = min(effective machines - used,
  booking crew slots - used operators)` per pass, and claims one machine and one
  operator per progressing order (`src/farmbench/engine/scheduler/index.ts:790-810`,
  `:1225-1340`).
- `phaseCapacity.fieldHours` and the crew-hour budget bound the pass
  (`scheduler/index.ts:737-760`; `capacity.ts:476-533`).
- Completed orders settle effects and ledger costs (`scheduler/index.ts:1520-1550`,
  `:2452-2490`).

## What works

Mechanically, one more crew slot or one more serviceable machine raises the
binding bound, so more orders can bind in a pass, and each bound order is
advanced and settled rather than marked. This is source-verified.

## What is broken or missing

- No fixed-seed before/after dispatch-count comparison was run (not re-probed).
  The throughput gain is bounded by other constraints (fields trafficable,
  operators qualified, trucks for haul orders, daylight hours, crew hours), so a
  purchase can raise the slot count without raising completions. A single number
  in the capacity readout is therefore not evidence of throughput - exactly the
  distinction the prompt insists on.
- Onboarding reduces new hires' effective hours for 14 days
  (`labor.ts:322`, `capacity.ts:371-390`), so a hire's throughput contribution
  ramps; slots rise immediately, hours lag.
- A machine that is grounded (condition < 40) or undelivered contributes zero, so
  "bought" is not "added".

## How to fix

For evidence, run the same seed and phase window twice - baseline vs after
`hire_worker`/`buy_machine` - and compare `progressed.length` and completed
order ids from `runScheduler` telemetry (or the observation's work-order
progress), not the capacity number. Add the scenario to the scripted library.
For the product, surface "slots vs effective hours" separately in
`get_action_capacity`.

## Runtime status

Not re-probed.
