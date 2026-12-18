# Gate 10 - Repeatable and economical

**Verdict: NOT VERIFIED for economics; PASS (source-derived) for technical support.**

Evidence class: **source-verified** for the determinism and bound claims;
**no runtime-probed** evidence exists. A multi-season run was not executed.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | full weather/tool surface in Gates 1-9; `advance_one_day`/sleep is the only multi-day path | `runner/phase-controller.ts#parseSleepRequest` |
| Registration/availability predicate | `availableToolsForState` | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | dispatcher sessions commit validated replacement state | `runner/dispatcher.ts#invokeTool` |
| Engine mutation | canonical ordered systems only | `engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet` |
| Scheduler/Night caller | 4 phases/day x 365 = 1,460 ticks/year; 730-day horizon supported | `core/calendar.ts#TICKS_PER_CROP_YEAR`; `runner/results.ts` horizon `1..3650` |
| Persisted state | full `FarmState` per snapshot | `persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Observation/alert | per-round rebuild, trimmed to context | `engine/observe.ts#buildObservation` |
| Recovery action | Gate 7 |
| Buyer/disposal gate | Gate 8 |
| Ledger/NAV settlement | Gate 9 |
| Exact source symbol and evidence class | `src/farmbench/core/rng.ts#uniform`; `core/canonical.ts#canonicalHash`; `engine/tick.ts#runTick` - **source-verified** | this session |

## Technical-support evidence (source-derived)

- Determinism: draws are stateless, addressed by seed/stream/day/phase/index
  (`core/rng.ts#uniform`), and phase coordinates can fold entity identity
  (`#rngPhaseCoordinate`). There is no mutable generator state to leak.
- Fixed order: `CANONICAL_SYSTEM_ORDER` plus `assertSameSystemSet` rejects a
  divergent system set; `runTick` advances the clock once and passes the
  completed clock to every system (`engine/tick.ts#runTick`).
- Weather is a pure function of seed, day and persisted regime, so a replay
  reproduces it.
- Bounds: every reviewed loop is bounded by the day, the field list, a catalog
  size or a published cap. The invariants hub runs at Night close and on snapshot
  reads, so a corrupt legacy fails at the phase boundary.
- Multi-season terminal state: the clock rolls indefinitely and the horizon is
  configurable; bankruptcy short-circuits `endPhase`
  (`src/farmbench/engine/facade.ts` 336-338).

## Support-cost notes (no runtime claim)

- `state.events` is append-only and never pruned (F-10-12). `activeHazardCount`
  scans it per tick (`events.ts` 917, 1397) and `compoundLossFactor` scans it per
  agronomy tick (1428), so cost grows with elapsed days: roughly O(events) per
  tick and O(days^2) over a long run. Event records also enter every snapshot and
  canonical hash. This is a scaling cost, not a proven harness fault.
- `hotDayStreak` walks back at most the current day (`events.ts` 626-645), bounded.
- The compound campaign replays every crop year once armed (F-10-09), so a
  730-day run repeats the same step days twice.

## Economic evidence

None can be claimed without execution. The economic questions (does a second
hazard produce a larger loss than either alone; is the repair cheaper than the
damage; does next-season value reflect the legacy) are answered structurally in
Gates 3/4/7/9 but not measured. A runtime probe on the public dispatcher with a
fixed seed would be required, and was not authorized.

## Why not "Not functional"

The source shows a complete, deterministic, bounded chain with live callers for
damage, persistence, refusal and settlement. The gaps are specific (F-10-01 to
F-10-12), not an absent system.
