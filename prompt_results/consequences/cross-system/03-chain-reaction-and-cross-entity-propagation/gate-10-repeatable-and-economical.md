# Gate 10 - Repeatable and economical

**Verdict: PASS (source-derived; runtime not re-probed)**

**Evidence class:** source-verified for determinism and bounds; committed-artifact for the 730-day reference contract.

A second cycle or 730-day run is expected to terminate without harness faults because every loop is bounded, every stochastic draw is seed-addressed, and the system order is fixed. Technical support is separate from economic viability: this gate says the harness survives, while gate 9 and the economic result say whether the farm is better off.

| Criterion | Evidence |
|---|---|
| Deterministic draws | `core/rng.ts#uniform` keys every draw by seed, stream, day, phase and index; `RNG_STREAMS` isolates domains |
| Canonical identity | `core/canonical.ts#canonicalHash` sorts keys by UTF-16 code units and rejects unstable values |
| Fixed tick order | `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `#assertSameSystemSet` rejects added/dropped systems; `systems.ts#standardSystemNames` is the expected set |
| Bounded cascade loops | `runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS` (5); `scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` (21), `#OVERDUE_BUMP_CAP` (7), `#MACHINE_HOLD_DAYS` (5) |
| Bounded collections | `foundation-seams.ts#FOUNDATION_BOUNDS` caps health episodes (64), worker seams (32), instruction audits (200), task assignments (120); `livestock-movements.ts#HERD_MOVEMENT_CAP` (256); `#MATERIAL_VECTOR_MARKER_CAP` (8) |
| Bounded compounding | `settleMortality` clamps mortality debt and the within-herd share; `mycotoxinRiskIndex` clamps 0..100; `breakdownHazard`/`machineBreakdownProbability` cap at 0.25/0.6 |
| 730-day contract | Committed `docs/reference/consequence-wheat-730d-baseline.json` (seed `1`, `days: 730`, winter wheat) pins the year-boundary expectation: no diff except the clock advance, zero new lots, zero new ledger postings, zero cash movement attributable to wheat; it explicitly notes it is a boundary contract, not a full 730-day engine trace, and points at `tests/unit/wheat-730d-replay.test.ts` |
| Fault isolation | `tools/tool-codes.ts#classifyToolError` keeps agent mistakes as domain rejections; `utils/../core/errors.ts#HarnessError` fails the attempt instead of scoring it; provider errors end the day (`providers/session.ts#runProviderDay`) |

Economy: no per-tick path in the traced chains grows state without a cap, and no recovery path can be taken for free (gate 7). The audit does not claim a measured 730-day runtime; no probe was authorized, so termination and cost are source-derived. Repeat seeds `2` and `3` are declared in the run identity but not executed.
