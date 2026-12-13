# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the Night gate holds, or is it cosmetic?

## What works

- Rejections are recorded per call: the dispatcher appends a transcript entry with `errorCode` set to the rejection code (`src/farmbench/runner/dispatcher.ts:962-992`; `TranscriptObservation.errorCode`, `src/farmbench/engine/observe.ts:1798-1805`), and persisted phases commit the transcript slice through `commitSessionPhase` (`src/farmbench/runner/session-commit.ts:84-117`).
- The gate is structural, not a metric: it sits in the only dispatch choke point, so a Night mutation cannot settle state even if the evidence trail were missing (`src/farmbench/runner/dispatcher.ts:1164-1184`).
- The state invariant gate still runs on the Night close, so a mutation that somehow slipped would likely fail tick/day/phase or domain invariants (`src/farmbench/engine/facade.ts:333-339`; `src/farmbench/engine/state/invariants.ts:121-130,1236-1258`).
- Unit tests pin the behavior: the Night dry-run rejection (`tests/unit/agent-readiness-wave-h.test.ts:222-247`), wrong-phase rejection (`tests/unit/runner/dispatcher-tool-matrix.test.ts:176-190`), and dry-run non-mutation (`tests/unit/runner/dry-run-safety.test.ts:22-52`). They are evidence of intent, not runtime evidence in this audit.

## What is broken or missing

- **`FB-02-05` (Low): a standard fixed-seed year produces no evidence for the gate, because it never prompts Night.** The provider day loop runs morning, afternoon and evening; the evening `end_phase` cascade advances Night -> Morning in the same tool call (`src/farmbench/runner/phase-advance.ts:244-255`), and the loop then breaks on the day change (`src/farmbench/providers/session.ts:1159-1171`). Night systems still tick (four ticks per day), but the agent never makes a Night call, so there is no Night rejection in the transcript and no manifest field summarizing gate outcomes. Gate evidence exists only for forced/resumed Night sessions (restore with a Night clock) and the unit tests.
- No manifest field counts or attests Night rejections; a reader of a season archive cannot tell whether the gate was ever exercised.

## How to fix

- If gate evidence matters for benchmark validity, record per-attempt counters (calls by phase, rejections by code) in the manifest, and add a forced-Night smoke attempt (a resumed Night session) to the validity evidence. Otherwise state explicitly in `lat.md/simulation.md#Phase clock` that the gate is structural and not exercised by a standard year.

## Evidence

- `src/farmbench/runner/dispatcher.ts:962-992,1164-1184`; `src/farmbench/runner/session-commit.ts:84-117`; `src/farmbench/providers/session.ts:1159-1171`; `src/farmbench/runner/phase-advance.ts:244-255`; `src/farmbench/engine/facade.ts:333-339`.
- `src/farmbench/engine/observe.ts:1798-1805`; `tests/unit/agent-readiness-wave-h.test.ts:222-247`; `tests/unit/runner/dry-run-safety.test.ts:22-52`; `tests/unit/runner/dispatcher-tool-matrix.test.ts:176-190`.
- `lat.md/simulation.md#Phase clock`.
- Runtime: not re-probed.
