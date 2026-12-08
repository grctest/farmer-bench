# Seam-ordering farmer

Audit of same-tick producer-before-consumer ordering in the FarmBench tick, focused on agronomy-produced trafficability consumed by the scheduler.

## Overall verdict: Partially functional

`runTick` is the single choke point and enforces one fixed order deterministically. But in `CANONICAL_SYSTEM_ORDER` the consumer (`scheduler`, index 3) runs **before** the producer (`agronomy`, index 4). The scheduler therefore acts on the trafficability written by the previous tick, not the value produced in the same tick. Determinism holds; the producer-before-consumer guarantee for this seam does not.

Enhancement pass: `Partially functional` -> `Partially functional` (unchanged; all three findings reproduce). Counts: 3 confirmed / 0 corrected / 0 invalidated / 0 new. Severity of SEO-H1 retained at High as a contract violation, though its measured economic magnitude remains unproven (runtime not re-probed) and the machinery wear pass partly mitigates the unsafe-work window by re-checking frozen ground. The reorder fix is marked needs-improvement because `agronomy` itself reads scheduler-written work orders (`agronomy.ts:1418, 1630, 1653`), so a blind move creates the reverse stale read; splitting the trafficability write is the safer fix.

## Technical vs economic result

- **Technical:** order is fixed and validated (`tick.ts:33-50`, `144-163`); scheduler reads `field.trafficable` (`scheduler/index.ts:893`); agronomy writes it (`agronomy.ts:1412-1416`, `1506`).
- **Economic:** a one-phase lag in a pause gate, not a profitability blocker. Magnitude not measured (runtime not re-probed).

## Index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-01-orientation.md](stage-01-orientation.md) | Functional |
| 2 | [stage-02-canonical-order.md](stage-02-canonical-order.md) | Not functional — consumer before producer |
| 3 | [stage-03-tick-driver.md](stage-03-tick-driver.md) | Functional |
| 4 | [stage-04-producer-system.md](stage-04-producer-system.md) | Functional as producer |
| 5 | [stage-05-consumer-system.md](stage-05-consumer-system.md) | Partial — reads prior tick |
| 6 | [stage-06-same-tick-dependency.md](stage-06-same-tick-dependency.md) | Not functional |
| 7 | [stage-07-determinism-replay.md](stage-07-determinism-replay.md) | Functional (source) |
| 8 | [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md) | Not verifiable (runtime not re-probed) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Fixed evidence setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime **not re-probed**.
