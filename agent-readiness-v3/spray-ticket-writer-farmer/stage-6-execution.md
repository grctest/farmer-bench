# Stage 6 - Execution

**Question:** do applicator skill and coverage efficacy carry the ticket into the field, and does the execution path settle cleanly?

## Intended behavior

`lat.md/machinery-labor#Worker skill, authority, and standing rosters` says `workerSkillFactor` prices assigned-operator skill into settlement, and `lat.md/crop-operations#Interventions` says `sprayCoverageEfficacy` and `applySprayDriftComplaints` grade spraying. The persona expects a complete ticket to be executed exactly by a skilled applicator: stored precision fields flow into coverage and drift, and the operator's skill is part of that execution.

## What works now

- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (`:450-753`) is a real settlement path. It debits the matching product lot at cost (`:464-516`), computes over-rate burn, sub-label resistance, sprayer setup coverage via `sprayerCoverageFactor` (`:550-555`), scouting efficacy (`:556-561`), drift deposit loss via `driftDepositionFactor` (`:565-597`), and a final `sprayCoverageEfficacy` (`:598-604`). It mutates `sprayApplications`, `sprayRateByProduct`, weed seedbank, carryover, REI window, plant-back, and beneficials (`:632-713`), then routes to `applySprayDriftComplaints` (`:718`). `applySprayWorkOrder` (`:759-793`) additionally writes sprayer residue and contamination debits.
- Work orders bind a machine and operator or queue (`maybeActivateCropWorkOrder`, `registry-work-orders.ts:1119-1122`; `lat.md/scheduler#Crew capacity caveat`). Seed-1 probe: the first spray activated on `sprayer_pull_60ft`/`W-owner`; the second queued with `MACHINE_BUSY` and completed on a later phase. Label violations were recorded at creation and fined (4000c/5000c) by the Night inspection lottery (F-12, FIXED).
- `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy` (`:187-200`) is a clamped, deterministic efficacy model, and `src/farmbench/engine/workforce.ts#workerSkillFactor` (`:511-522`) is implemented and used - but only for harvest (see below).

## What is broken or missing now

1. **Applicator skill does not reach spray execution (F-06).** `workerSkillFactor` is called at exactly one production site, `src/farmbench/engine/crop-completion.ts:960`, where it scales a harvested lot's `settledValueFactor`. `applySprayWorkOrderCore` never consults `order.operatorId` or worker skill; efficacy at `crop-operations.ts:598` depends only on setup, drift geometry, scouting, contamination, and sub-label rate. The persona's "skilled applicator executes the ticket exactly" edge has no mechanic.
2. **Precision fields do not reach efficacy.** The `sprayCoverageEfficacy` inputs at `crop-operations.ts:598-604` omit `mapRef`, `bufferM`, `rateCardId`, `readBack`, and `stopRule`; the `instructionText` grade is likewise absent (stage 3). Ticket quality cannot improve coverage.
3. **NEW CRASH: fractional spray rates fail the invariant (F-07, High).** `applySprayWorkOrderCore` subtracts `quantityL = rateLPerAcre * order.acres` directly from liquid inventory lots (`:464-496`) without quantising. A legal rate of `1.5 L/ac` on 5 acres consumes 7.5 L and leaves `L-PO-000002.quantity = 42.5`. `src/farmbench/engine/state/invariants.ts:886-960` requires every inventory quantity to be a non-negative safe integer, so the next tick throws `TypeError: state contains a negative or unsafe quantity: inventory.L-PO-000002.quantity=42.5`. Seed-1 probe reproduced twice: spray created OK, then `end_phase` crashed. The label max for `herbicide-broadleaf` is 2.5 L/ac (`application-constraints.ts:518`), so 1.5 is a legal, precise rate - exactly the kind this persona would write. Integer rates (1.0, 2.0) settle cleanly.
4. **Setup aliases are partial.** `createSprayWorkOrder` reads `rateLPerAcre`/`rate_l_ac`/`rate` (`:886-887`) but ignores a `rateLPerAc` alias that the schema vocabulary elsewhere might suggest; the sibling sprayer-hygiene audit records the same class of alias split for `unclean_override`. This is a discoverability tax on precise callers.

## Exact fixes

- Pass `workerSkillFactor(state, order.operatorId)` into `sprayCoverageEfficacy`'s `baseEfficacy` at `src/farmbench/engine/crop-operations.ts:598-604`, mirroring its harvest use in `crop-completion.ts:960`; publish the factor in the completion result so the agent sees skill paid off.
- Fold ticket specificity into the same call as described in `stage-3-instruction-quality.md`: call `scoreSprayTicketInstruction`, use `specific` as a bounded efficacy bonus and `vague` as a rework-hours debit.
- Fix F-07 either by quantising liquid consumption to integer litres in `crop-operations.ts:464-496` (round `quantityL` and the residual `lot.quantity` with `Math.round`, keeping the chemistry ledger tied to the rounded amount), or by relaxing `src/farmbench/engine/state/invariants.ts:886-960` to require finite non-negative quantities with `unit === 'L'` tolerance while retaining safe-integer checks for money and counts. Add a regression test for a 1.5 L/ac pass over 5 acres.
