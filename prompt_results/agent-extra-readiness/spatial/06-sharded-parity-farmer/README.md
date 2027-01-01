# Prompt: The sharded-parity farmer

Audit of `prompts/extra-prompts/spatial/06-sharded-parity-farmer.md` — does the reference/sharded Night-close parity harness actually compare two implementations and publish a trustworthy result? Re-derived on 2026-12-29 from current source plus fixed-seed (`--seed 1`) probes.

## Verdict (post-implementation, 2026-12-31)

**Implemented and verified — every finding in this report is fixed in the current tree.** The parity harness now publishes a trustworthy, canonical-checksum-gated verdict and is reachable/observable by an agent:

- `parityFailuresForSample` (and therefore `comparePerformanceProfile` → `performanceParity.pass` → `publishable`) gates on canonical 6dp `checksumScalar` identity; exact-bit identity and digests are published diagnostics. The performance profile now evaluates an 18-layer interleaved raster with non-associative values.
- `shardParityNoticeForEntry` and the new `gridShardParityForEntry` shape the live layers into one interleaved `cells × 18` raster with `layers = 18`, matching the kernel stride, and report "grid reduction parity".
- `get_grid_status` publishes a per-field `shardParity` block and the new read-only `get_shard_parity` tool returns it on demand, so an agent playing a season can observe the guarantee.
- The summary `parity` block carries the worst-case shard count (8), `--profile` publishes per-count deltas, `grid_night_close` is timed on the 8-shard path, the contradictory `advisory` flag is gone, and `hashF32` hashes true 4-byte float32 values.
- `verifyNightCloseParity` is now called by `runPerformanceProfile`; the dead `shardChunks` export was removed and its test retargeted to `planGridShards`. Omitting `shardCount` now defaults to 4 shards.

See `findings-and-fixes.md#Implementation status (2026-12-31)` for the per-finding table and `verification.md` for the commands and results. The original audit verdict below is retained as evidence.

## Audit verdict (pre-implementation — retained evidence)

**Partially working — the comparison is real and wired into the release gate, but the published guarantee is not trustworthy and is not reachable by an agent.**

- **What is real:** `runPerformanceProfile` runs `nightCloseSync` (`referenceNightClose`) against `nightCloseShardedInline` on the same input at shard counts 1/2/4/8, publishes per-count values and `hashF32` digests, and the gate recomputes `bitIdentical`/digest equality from those numbers (`comparePerformanceProfile` → `performanceParity.pass` → `publishable` in `scripts/validity-gates.ts`). Probe 03 confirms the verdict passes and all 7 required labels are present.
- **What breaks it:** the "bit-identical" claim is false in general — on the 18-layer rasters the live notice actually consumes, the two paths differ in the last bits at 2/4/8 shards (probe 05: `bitIdentical=false, checksumIdentical=true`) — yet the gate's strict `Object.is` passes only because the synthetic input is associative-exact. The notice also feeds 18 per-layer rasters with `layers: 18`, so it is not the live Night close (`closeDayCell`, unsharded) at all.
- **What is missing for an agent:** parity is operator-only (`farmbench run --shard-parity`); there is no tool, no `get_grid_status` field, and no worker-count knob on the 520-tool surface. Neither close path touches run state, and parity is never scored or settled.
- **Dead exports:** `verifyNightCloseParity` and `shardChunks` have no live caller.

## Report contents

- [01-orientation.md](01-orientation.md) — which close path a seed-1 run uses; no worker-count tool
- [02-reference-close.md](02-reference-close.md) — `nightCloseSync` output and `hashF32` fingerprint
- [03-sharded-close.md](03-sharded-close.md) — `nightCloseShardedInline` vs reference; bit-identity is false in general
- [04-single-shard.md](04-single-shard.md) — `input.shardCount ?? 1` default makes parity tautological
- [05-caller-trace.md](05-caller-trace.md) — every live caller of both paths
- [06-cell-fingerprint.md](06-cell-fingerprint.md) — `hashF32` digests across paths
- [07-run-state-effect.md](07-run-state-effect.md) — neither path mutates canonical run state
- [08-evidence-settlement.md](08-evidence-settlement.md) — what the harness publishes and how it settles
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — method, evidence classes, probes, 365-day limitation

## Method

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed `--seed 1`), `committed-artifact` (seed-1 full-year timing reference only).
- Probes live in `probes/` with their captured outputs.
- Full 365-day live dispatcher years were not run (~6.3 s/tick per the committed seed-1 baseline); see `verification.md`.
