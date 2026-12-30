# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional** — the state, ledger and invariant seam
is live and repeatable at source level; economic viability was not probed and
cannot be concluded from this source-only pass.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Tick + invariants | `runTick` (`engine/tick.ts:83`); `assertStateInvariants` (`engine/state/invariants.ts`); dispatcher asserts post-invoke (`runner/dispatcher.ts`) | invariants run after every tool invocation and at the tick/Night boundary | source-verified |
| Ledger | `postLedgerEntry` (`engine/ledger.ts`); `applyEffects` | cash recomputed from the ledger; one-time keys for maintenance, lay-up, repair, repairs and sales | source-verified |
| Year boundary | `clock` day rollover at 365; `layUpThroughYearIndex`, `lastColdExposureYearIndex`, `deepCompaction` carryover on absolute ordinals | state persists across the boundary; the year cap resets | source-verified |
| NAV | `scoreFarmRun` (`engine/scoring.ts`) | machinery NAV = sum of `resaleValueCents`; receivables included; forced basis 0.75 | source-verified |
| Guard paths | see [11-failure-modes-recovery.md](11-failure-modes-recovery.md) | all eight failure paths are non-destructive | source-verified |
| Acceptance suite | `tests/unit/entity-readiness/equipment-chisel-plow-12ft.test.ts` | 31 entity tests cover acquisition, binding, wear, repair, lay-up, calibration and auction seams | committed-artifact |
| Fixed-seed run | none executed (no operator authorization for a dispatcher probe) | runtime behavior and terminal state **not** re-probed | not verified |

## End-to-end trace

1. **Exposed / reachable** — the full public loop is
   `get_machinery_status` / `get_soil_report` → `configure_machine` →
   `start_work_order(till)` → `activate_work_order` → `advance_one_day` →
   `schedule_maintenance` / `repair_machine` / `lay_up_machine` →
   `sell_machine` / auction. All are provider-visible at `M/A/E`.
2. **Executed** — the scheduler progresses the bound tractor+plow, charges the
   switch time, draws fuel from the tractor tank, wears both machines at Night,
   runs the odometer, applies model/services at Night, and completes the order
   into `applyFieldOperationCompletion`. `runTick` then runs the agronomy tick,
   which consumes the persisted residue and compaction.
3. **Effective** — a fixed-seed 365-day year can be assembled from source:
   fuel ≈ 14 L/h × (9.11 h + 0.5 h) × 135¢/L ≈ 18,200¢ per 40-acre pass; wear
   ≈ 0.48 condition points per mild pass; routine service at 100 engine-hours
   costs the condition-gain dealer quote (180,000¢ at condition 60); the plow
   itself needs no acquisition (opening fleet). Whether the resulting residue,
   compaction-relief and replant benefits exceed those costs is an economic
   question this source pass cannot settle.
4. **Observable** — status, soil report, observation alerts and pause reasons
   disclose condition, hours, calibration, trafficability, residue and
   compaction before and after each step.
5. **Settled** — fuel, wear, maintenance, repair, lay-up and disposition post
   once; NAV reflects the persisted plow value; the year boundary retains
   condition, residue, compaction and calibration stamps.
6. **Repeatable** — a second year re-uses the same authorities; the plow's
   condition and hours persist, calibration expires on the 365-day stamp, and
   the cold-exposure counter resets on the year index.
7. **Guards** — all eight failure paths return before mutating state; no
   rejected order changes soil, creates a stand, or mints cash.

## Notes and gaps

- **Technical support: partially functional.** The source-level loop is coherent
  and mostly wired, with open findings:
  CH12-001 (calibration fuel uplift not in tank draw, Medium), CH12-002
  (status `acresPerHour` null, Low), CH12-003 (no catalog implement weight,
  Low), CH12-004 (engine-level duplicate gap, Low), CH12-005 (no till-completion
  idempotency key, Low), CH12-006 (no field history entry, Low) and CH12-007
  (generic 6 kph speed fallback, Low).
- **Economic result: not established.** No fixed-seed 365-day dispatcher run
  was executed, and generic reference profitability is explicitly not accepted
  as evidence for this entity. The arithmetical pass cost above is a source
  derivation, not a runtime result.
- Repeating a second year is expected from the persisted-state design; the
  acceptance tests cover the year-boundary lay-up and the odometer seam but not
  a full two-year run.
