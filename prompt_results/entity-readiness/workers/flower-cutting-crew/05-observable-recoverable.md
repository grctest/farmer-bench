# Gate: Observable and recoverable

**Verdict: Partially observable.**

Observable:
- `buildObservation` publishes `readiness.crew` with `specialty`, `noShowProb`,
  `hoursUsedToday`, `shiftHours`, `ppeStocked`, `injury`, `illness`, and
  `qualifiedOperations` derived from `operatorQualifiedForOperation`.
- `get_flower_enterprise_budget` publishes the per-crop labour cost stack from
  `flowerCutLabour` postings.
- Refusal notices carry `enablingTool` (`hire_worker`, `buy_ppe`,
  `build_structure`, `repair_structure`, `configure_machine`).

Not observable:
- The `flowerCutLabour` postings (hours, pay, keys) are not exposed in
  `buildObservation`; only the enterprise budget read aggregates them.
- A `flower_cutter`'s `qualifiedOperations` shows no cut operation (FCC-01),
  misleading an agent into believing no cut work is available.

Recoverable:
- Refusals are specific and non-destructive; retries after buying PPE and
  hiring a worker work.
- Exception: a bound owner operator is refused after scheduler acceptance
  (FCC-12); and `ownerCrewFallback` completes without a posting (FCC-13).

Evidence: source-verified.

