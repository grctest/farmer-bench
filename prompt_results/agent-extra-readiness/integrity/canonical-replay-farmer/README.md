# The canonical replay farmer — audit report

Audit of `prompts/extra-prompts/integrity/10-canonical-replay-farmer.md` through one narrow lens: **canonical hashes, sealed manifests and replay frames stay bit-identical end-to-end through the public tool surface**. Re-derived from the current tree on 2026-12-29 with fixed-seed (`--seed 1`) dispatcher probes and the committed seed-1 reference artifacts.

## Verdict

**Pass — after implementation (2026-12-31): the canonical-replay chain is live and bit-identical, and every finding from the original audit is fixed and verified.**

Original pre-implementation verdict (2026-12-29):

> **Qualified pass — the canonical-replay chain is live and bit-identical on every exercised surface, with one live-wiring defect and one metadata tamper gap.**

- `canonicalHash` is the single deterministic serialization source (`canonical.ts:68` → `hashCanonicalBody` → `farmbench-canonical-json-v1\0` + SHA-256). It is key-order independent, `-0`-normalised, and rejects non-finite/unsafe numbers and cycles; probe confirms identical digests across two independent seed-1 runs.
- `stateHash` (`facade.ts:447`) delegates directly to `canonicalHash` with no cache or divergent path; the dispatcher envelope (`dispatcher.ts:682-704`) and `get_observation` (`registry/observe.ts:362`) and `snapshot()` (`facade.ts:439`) all report the same canonical digest.
- `buildFullReplayTimeline` (`replay-cursor.ts:320`) merges persisted day logs, events and transcript deterministically; seed-1 probe shows byte-identical timelines on repeat, tick-monotonic ordering and replay frames whose `stateHash` equals the raw SHA-256 of their canonical state (the documented second hash family).
- `verifyRunManifest` (`run-manifest.ts:112`) re-derives `canonicalHash(state)` and now also runs `assertStateInvariants(state)` (`run-manifest.ts:119`): a hash-valid but domain-invalid state is rejected, not accepted.
- Re-run probe: the same fixed-seed (`seed 1`) action script produced identical step hashes, terminal hash, snapshot hash and **byte-identical manifest JSON** across independent runs.

Findings (see [findings-and-fixes.md](findings-and-fixes.md)):

1. **Medium** — the dispatcher's documented pre-call hash witness (`stateHashBefore`/`navCentsBefore`) is never emitted on the public `invokeTool` path: `invokeToolDispatch` caches the result (`dispatcher.ts:1109`) before `invokeToolInternal` short-circuits on reference equality (`dispatcher.ts:1010`). An agent cannot prove "state before = after" on a refusal.
2. **Medium** — no live 365-day dispatcher year was run (≈15.7 s per simulated day in this environment → ≈95 min per year). The committed seed-1 reference artifact is `profitable: false` (`profitCents: -23045970`, `harvestedCropLots: 0`), so year-scale "profitable canonical replay" cannot be demonstrated from committed evidence.
3. **Low** — `verifyRunManifest` shape-checks `createdAt` but never re-derives it from the clock; a tampered `createdAt` still verifies.
4. **Low** — the two hash families (`canonical` vs `raw-sha256`) are intentionally distinct and documented (`specified in state-identity.ts`), but the replay frame exposes only the raw family while the observation envelope exposes only the canonical family; an agent comparing them sees a spurious mismatch.
5. **Low** — `buildFullReplayTimeline` has no agent-facing tool; its only production caller is the `timeline` CLI (`cli/commands/timeline.ts:83`).

## Evidence classes

- `source-verified` — symbol/file citations and live-caller chains read directly in the current tree.
- `runtime-probed` — fixed-seed (`--seed 1`) probes executed 2026-12-29; commands and outputs in [verification.md](verification.md).
- `committed-artifact` — shipped seed-1 JSON (`docs/reference/scripted-year-baseline.json`, `realism/bench/bench.json`).
- `lat.md` — design-intent citations.

## Report contents

- [verification.md](verification.md) — evidence classes, probe log, anchor/caller checks, limitations.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- [01-orientation.md](01-orientation.md) — does the agent see the canonical state hash before and after actions?
- [02-canonical-hash.md](02-canonical-hash.md) — is `canonicalHash` the single deterministic serialization source?
- [03-facade-hash.md](03-facade-hash.md) — does `stateHash` delegate to canonical hashing?
- [04-replay-timeline.md](04-replay-timeline.md) — do replay frames reproduce the run deterministically?
- [05-manifest-sealing.md](05-manifest-sealing.md) — does `verifyRunManifest` verify the sealed artifact?
- [06-re-run-probe.md](06-re-run-probe.md) — same fixed seed twice: hashes, frames and manifest bytes.
- [07-domain-validity-gap.md](07-domain-validity-gap.md) — does a hash-valid, domain-invalid state still pass?
- [08-evidence-settlement.md](08-evidence-settlement.md) — year-scale evidence and settlement.

## Method

- Read `README.md` plus the four focus docs (`provenance-integrity`, `runner-internals`, `persistence`, `validity`) and no other `lat.md` subtree.
- Traced each prompt-named symbol to its live callers in `src/` and resolved its `lat.md` anchors.
- Ran three standalone fixed-seed probes from `/tmp/canonical-replay-probes/` (so the report's `prior/` and `probes/` folders, which do not exist, were left untouched); sources are reproduced in [verification.md](verification.md).

## Implementation status (2026-12-31)

All findings in [findings-and-fixes.md](findings-and-fixes.md) are **Implemented and verified**; details and command evidence are in its "Implementation status" section and in [verification.md](verification.md).

| Finding | Severity | Status | Key change |
|---|---|---|---|
| F1 | Medium | Implemented and verified | `invokeToolInternal` decides fresh-vs-replay from pre-dispatch cache presence; fresh unchanged calls publish `stateHashBefore`/`navCentsBefore`. |
| F2 | Medium | Implemented and verified | `--horizon-days` on the dispatcher `noop_loop` runner + committed `docs/reference/canonical-replay-fixture.json` (seed 1, 1 day, 5 frames) checked by `scripts/canonical-replay-fixture.ts` and `scripts/check-reference-year.ts`. (Full 365-day live sweep remains environment-limited at ≈95 min.) |
| F3 | Low | Implemented and verified | `verifyRunManifest` re-derives `createdAt` from the run clock; legacy wall-clock values need an explicit `allowLegacyCreatedAt` allowance. |
| F4 | Low | Implemented and verified | Replay frames expose `canonicalStateHash` + `stateHashFamily: 'raw-sha256'`; `get_observation` exposes `stateHashFamily: 'canonical'` + `rawStateHash`. |
| F5 | Low | Implemented and verified | Documented in `lat.md/runner-internals.md` that `buildFullReplayTimeline` is operator/CLI-only by design because replay reads the persisted store. |

