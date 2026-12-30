# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional** — persistence, invariants and scoring
hold in source, but technical reachability of the deep-rip effect is broken
(SUB-01) and no fixed-seed 365-day probe was authorised, so economic viability
is **not established**.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Tick wiring | `engine/tick.ts#runTick` (`CANONICAL_SYSTEM_ORDER`) | scheduler runs before agronomy before machinery; all phases execute | source-verified |
| Ledger | `engine/ledger.ts#postLedgerEntry` + `postOnceKeyedLedgerEntry` | balanced journal; cash is recomputed from the ledger; once-keys protect repair/spill/sale | source-verified |
| NAV | `engine/scoring.ts#scoreFarmRun` | machine resale + soil-quality `deepCompaction` sub-bucket + receivables; leased machines zero | source-verified |
| Invariants | `engine/state/invariants.ts#assertStateInvariants` | runs on post-invoke state in `runner/dispatcher.ts`; machine id/binding/shed-reference checks | source-verified |
| Cross-year carry | `soil-grading.ts#deepCompactionCarryover` | 90 % per crop year at absolute ordinals | source-verified |
| Year-boundary state | `machine.layUpThroughYearIndex`, `leaseExpiryYearIndex/Day`, `deepCompaction`, `rootingDepthCm` | persisted on the machine/field; read after rollover | source-verified |
| Second-cycle math | `applyMachineWear`, `machineHoursUntilService`, `machineMaintenanceCostCents` | condition/service reset on service; second pass repeats | source-verified |
| Guard paths | stage 11 codes | all rejection paths are non-destructive | source-verified |
| Economic viability | — | **not established**: no dispatcher probe, no seed run | — |

## Source-derived arithmetic (not a runtime claim)

- A 40-acre subsoiler pass at 3 m × 5 kph × 0.8 efficiency is ≈ 13.5 h.
- At the 150 hp tractor's 14 L/h, that is ≈ 189 L, up to ≈ 217 L with the
  15 % deep-till draft uplift.
- At 120 ¢/L + 15 ¢/L delivery (no bulk tier at that volume), fuel is
  ≈ 25,500–29,300¢ for the pass; 500 L and 1,000 L buys would earn 2 %/5 %
  discount.
- A 20-point repair on a 900,000¢-basis subsoiler quotes ≈ 180,000¢ dealer
  (or ≈ 90,000¢ + parts at a qualified yard), before hours/age haircuts.
- These numbers show the cost scale, not whether one seed's compaction relief
  and crop response pay for them.

## Repeatability and economic conclusion

1. **Exposed / Reachable** — the life cycle runs through tools except the
   deep-rip settings (SUB-01).
2. **Executed** — the scheduler, machinery, agronomy and scoring systems all
   run in the canonical order each tick.
3. **Effective** — a deep pass would reduce `deepCompaction` and raise
   `rootingDepthCm`, changing harvest grading and NAV; a shallow pass would
   not.
4. **Observable** — the readouts carry the changed state and the alerts.
5. **Settled** — cash, inventory, NAV and receivables post once; invariants
   hold.
6. **Repeatable** — the state persists across a year boundary and a second
   cycle repeats.

**Economic result: not established.** A fixed-seed 365-day public-dispatcher
probe was not run (no operator authorisation); generic reference margins are
not evidence for this entity.

## Open blockers by severity

- Critical: SUB-01 (deep-rip settings unreachable from the public tool).
- Medium: SUB-02 (condition-blind deep relief), SUB-03 (calibration uplift
  not on the tank draw).
- Low: SUB-04, SUB-05, SUB-06, SUB-07.
