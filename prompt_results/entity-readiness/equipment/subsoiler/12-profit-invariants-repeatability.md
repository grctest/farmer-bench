# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — structural persistence and invariant placement are source-verified; no fixed-seed 365-day run was executed, so neither technical repeatability nor economic viability is claimed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | full tool surface registered and provider-visible |
| Reachable | PASS | opening fleet + baseline scenario; acquisition path available |
| Executed | PASS | handlers → engine writers → scheduler/Night → ledger all have live callers |
| Effective | PARTIAL | soil/fuel/cash variables change; two mechanic gaps (stages 5, 9) |
| Observable and recoverable | PASS | observations, alerts, codes and enabling tools present |
| Settled and durable | PASS | `runTick`, `postLedgerEntry`, `assertStateInvariants` enforce persistence |
| Repeatable and economical | NOT VERIFIED | no fixed-seed year run; no profitability claim |

## Trace (structural, source-verified)

A full season's state transitions are wired: `buy_machine` (or lease) → `configure_machine` → `start_work_order` with validated `deep_till` settings → `activate_work_order` (150 hp floor) → scheduler productive hours and fuel posting → `applyFieldOperationCompletion` → Night machinery system (wear, calibration, odometer, lay-up, cold exposure, scheduled maintenance, lease return) → `sell_machine` / auction settlement → `scoreFarmRun` / `navCore`. `engine/systems.ts` registers `createMachinerySystem` in `createStandardSystems`; `engine/tick.ts#runTick` advances the four-phase clock, runs the canonical ordered system set and calls `assertSummaryInvariants` plus `assertStateInvariants` on the resulting state (lines 102–118). `runner/dispatcher.ts` additionally calls `assertStateInvariants` and `assertNoCatalogReferences` on post-invoke state (line 1620). `postLedgerEntry` (`engine/ledger.ts:150`) refuses unbalanced postings and honours once-keys across replay, so purchases, repairs, lay-up and sales post exactly once. Condition, compaction, rooting depth, fuel, inventory and resale all live in persisted `FarmState` slices that survive a tick, phase and year boundary (`layUpThroughYearIndex`, acquisition stamps, `lastColdExposureYearIndex`).

A second-year path exists in principle: field `deepCompaction` / `rootingDepthCm`, machine condition/hours/resale and lay-up stamps are all persisted fields consumed on later reads; no helper in the loop is a one-shot in-memory value. The failure paths in stage 11 return the original state, so guard runs do not corrupt the season.

## Technical support vs economic viability

- **Technical support (source-verified, partial):** every named symbol in the prompt has a live caller; the loop is real rather than record-only. The two open mechanic gaps (condition-blind deep relief, depth-blind capacity) mean the simulated consequence of a deep pass is incomplete, but the loop does not crash or mint cash on rejection.
- **Economic viability (not verifiable):** no seed was run. Source arithmetic shows the high-draft diesel path (`deepTillFuelUpliftPct`, `tillagePolicyFor.fuelMultiplier`, delivered 120c+15c/L with bulk tiers) is charged against the compaction benefit, and that a used purchase mints NAV far below price paid ([SUB-USED-NAV](../findings-and-fixes.md)). Neither a single seed nor a reference margin was used to declare the subsoiler profitable; the recorded `subsoiler-audit-2026` / `reference` / `baseline` / 365-day decision is bookkeeping only.

## Resolved since prior audit

- Invariants post-invoke from `runner/dispatcher.ts` — **Resolved**.
- F-EQ-02, lay-up tool, deep-till settings/fuel seam, cold-exposure cap — **Resolved** (see [findings-and-fixes.md](../findings-and-fixes.md)).

## Findings

- [SUB-CONDITION-RELIEF](../findings-and-fixes.md) — High (affects measured relief / repeatability of the agronomic result).
- [SUB-DRAFT-CAPACITY](../findings-and-fixes.md) — Medium (affects seasonal time and fuel economics).
- [SUB-USED-NAV](../findings-and-fixes.md) — Medium (affects NAV/economic reconciliation).

Back to the [pack index](../README.md).
