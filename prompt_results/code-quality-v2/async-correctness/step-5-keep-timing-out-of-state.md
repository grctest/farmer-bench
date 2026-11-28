# Step 5 — Keep timing out of state

No wall-clock value reaches state or a canonical hash; the scoped timing abstraction is partial but not a determinism defect.

## Evidence

- **source-verified:** `src/farmbench/providers/session.ts:603` uses an injectable `options.telemetry?.now`; `src/farmbench/providers/types.ts:107,135` accept `nowMs` for retry hints.
- **source-verified:** `src/farmbench/providers/openrouter.ts:100,152` and `ollama.ts:71,126` call `Date.now()` directly for latency telemetry only. `lat.md/design-decisions.md:11-17` requires wall-clock time to be excluded from state and hashing; no such path was found.
- **runtime-probed:** fixed-seed replay probe (determinism audit) matched 13/13 dated hashes across two runs; `lat.md/code-quality-improvements.md:21-25` records that `latencyMs`, `telemetryErrors` and similar fields are evidence-only in `attemptContentHash`.

## Proposed work

None required; the previously reported scoped-timing gap is **resolved as a non-defect**. If latency telemetry must become host-independent later, inject a clock into adapter constructors rather than clamping `Date.now()` after the fact.
