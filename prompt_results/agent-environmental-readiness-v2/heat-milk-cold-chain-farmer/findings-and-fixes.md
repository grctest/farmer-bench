# Findings and fixes - heat, milk, cold chain

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. One cooler failure books milk loss on several unreconciled legs

- Evidence: (a) `tankDumpShare` scales collected units in the tick;
  (b) `src/farmbench/engine/livestock-tick.ts` lines 627-655 post a
  `Dumped bulk milk loss` ledger entry when the share reaches 1;
  (c) `src/farmbench/engine/labour-management.ts#resolveNightEmergency` applies
  `productLostUnits` defaulting to `1` for `cooler_failure` regardless of held
  milk. The prompt's caveat records the fabrication/multiplication.
- Impact: the same failure can remove milk once and charge it two or three
  times, so the agent over-invests in mitigation or the score is distorted.
- Fix: make the graded tank dump the single loss authority (one unit reduction,
  one ledger entry for its value), and have `resolveNightEmergency` report that
  loss rather than a default unit; add a reconciliation test.

## Medium

### M1. No action can end an active cooler-failure event

- Evidence: `src/farmbench/engine/livestock.ts` reads
  `coolerFailure = isEventActive(state.events,'cooler_failure',ticks)`; `serviceCooler` changes the cooler seam only, and no tool cancels the event.
- Impact: paid mitigation cannot stop the failure while it runs.
- Fix: have a completed cooler service (or a new tank machine) clear or downgrade the event, with a notice.

### M2. Two warm-tank curves with unclear application

- Evidence: `tankDumpShare` (4-9 C graded) and `milkSpoilageShare` (hours-based) both price warmth.
- Fix: document which outlet uses which, or collapse to one curve.

## Low

### L1. Daily tMax reused as ambient for every tick

- Evidence: `dairyTankTick({ambientC: runWx.tMaxC})` at all four phases.
- Fix: use a phase-aware ambient (e.g. tMax in the afternoon, tMin at Night).

### L2. Dump notice lacks the cents lost

- Evidence: `tankDumpNotice` message has temperature and a qualitative statement.
- Fix: include the computed loss in the notice data.

## Checked and working

- Ambient heat reaches the tank tick from the regime-aware weather.
- `nextTankTempC` models passive warming, cooler removal and failure.
- `tankDumpShare` and `milkOutletBlock` grade the dump and zero payable milk when blocked.
- Cooler service is a priced, persisted mitigation path and the tank capacity is enforced in litres.
- `headWeightedTankTempC` gives the sale path the unclamped head-weighted temperature.
