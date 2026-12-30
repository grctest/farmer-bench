# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree.
Runtime probes were executed locally with Bun (installed `bun 1.5.0`; the repo
pins `1.3.14`) using fixed seed `1` for dispatcher sessions. No live model
provider was invoked.

## Source anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 85-entry hub |
| `src/farmbench/engine/state/invariants.ts#stateInvariantVerdicts` | yes | yes | yes | per-domain verdicts |
| `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` | yes | yes | yes | every-tick cheap tier |
| `src/farmbench/engine/delegation.ts#assertOrgHierarchy` | yes | yes | yes | org hierarchy gate |
| `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` | yes | yes | yes | coverage gate |
| `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | yes | yes | yes | journal reconciliation |
| `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` | yes | yes | yes | tautological today |
| `src/farmbench/engine/facade.ts#endPhase` | yes | yes | yes | night-close cadence |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | summary tier always |
| `src/farmbench/engine/state/types.ts#FarmState` | yes | yes | yes | core + optional seams |
| `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` | yes | yes | yes | snapshot read gate |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | recovery / rejection path |
| `src/farmbench/runner/dispatcher.ts#invokeBatch` | yes | yes | yes | batch semantics |
| `src/farmbench/core/money.ts#assertSafeInteger` | yes | yes | yes | money overflow guard |
| `src/farmbench/core/units.ts#CANONICAL_UNITS` | yes | yes | yes | unit vocabulary |

## Source files cited

- `src/farmbench/core/fallback-warnings.ts` — present
- `src/farmbench/core/money.ts` — present
- `src/farmbench/core/units.ts` — present
- `src/farmbench/engine/active-domains.ts` — present
- `src/farmbench/engine/delegation.ts` — present
- `src/farmbench/engine/facade.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scheduler/work-orders.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-foundation.ts` — present
- `src/farmbench/engine/state/invariants-livestock.ts` — present
- `src/farmbench/engine/state/invariants-waste.ts` — present
- `src/farmbench/engine/state/manure-invariants.ts` — present
- `src/farmbench/engine/state/types.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/housing.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/persistence/snapshot-storage.ts` — present

## lat.md references

All read for this report:

- `lat.md/simulation.md` (`Phase clock`, `Tick ordering`, `Farm state and invariants`)
- `lat.md/invariants.md` (`Invariant hub`, `Foundation and extra`, `Livestock and community`, `Sensing, water, waste, manure`, `Advanced systems`)
- `lat.md/state-seams.md`, `lat.md/state-model.md`
- `lat.md/finance.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`
- `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`
- `lat.md/error-model.md`, `README.md`

## Runtime probe summary

Probe scripts were written to `/tmp` and imported the current source tree.
No repository file was modified by the probes.

| Area | Probe count (rejections) | Outcome |
|---|---|---|
| Hub gate | 9 | expected rejections; one cadence acceptance (F4) |
| Foundation / org | 15 | all expected rejections except implicit-owner over-span (F1) |
| Scheduler | 10 | all geometric/cap rejections; fallback logged |
| Ledger | 12 + 5 money | all expected rejections; one duplicate-zero-row acceptance (F5) |
| Livestock / environment | 13 | all expected rejections except unbound species cap (F2) |
| Domains | 4 observations | guard cannot fail (F3) |
| Dispatcher recovery | 3 | state unchanged on rejection; session usable; per-call batch |

Representative raw outputs (verbatim messages from the probes):

```text
hub.schemaVersion=2            TypeError: state schemaVersion must be 1
hub.clock.ticks=-1             TypeError: state clock is invalid
hub.finance.cash=ledger+1      TypeError: ledger cash must equal the finance cash balance
hub.two.corruptions.verdicts   ["schema","clock"]
foundation.cycle.twoForemen    TypeError: delegation hierarchy contains a cycle
foundation.span6               TypeError: manager W-F exceeds span of control (6 > 5)
foundation.ownerSpan.forged11.noSeams  (no throw)
scheduler.coverage.overlap     RangeError: coverage runs must be sorted and non-overlapping
ledger.unbalanced              TypeError: ledger posting is not balanced: debits 100 != credits 99
livestock.overCapacity.housing TypeError: housing HSG-1 over capacity (60/10)
manure.massConservation        TypeError: manure storage mass is not conserved
parseSnapshotRow(schema=2)     PersistedDataError INVALID_PERSISTED_DATA: state schemaVersion must be 1
dispatcher unknown tool        NOT_FOUND; stateHash unchanged; next call OK
dispatcher mixed batch         [OK, NOT_FOUND]
```

## Failing repository tests observed (out of scope)

Running targeted repository tests in this environment produced:

- `tests/unit/engine/org-hierarchy-raw-seam.test.ts`: 3 pass.
- `tests/unit/engine/housing.test.ts`: failed at import with
  `ReferenceError: Cannot access 'HOUSING_GUIDE_MATRIX' before initialization`
  (`bun 1.5.0` vs pinned `1.3.14`); not caused by this audit and not related
  to the invariants exercised through direct probes.
- `tests/unit/runner/invoke-batch-independence.test.ts`: 3 pass, 1 pre-existing
  failure (`CERT_EXAM_FAILED` vs `VALIDATION_ERROR`); the batch-independence
  assertions themselves passed.

These were not modified or "fixed" because the prompt forbids touching
`src/` and tests.

## Summary

- Anchors checked: 15
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime rejections observed: 60+
- Silent acceptances reproduced: 3 (F1, F2, F3) plus 2 minor gaps (F4, F5)

