# Stage 7 — Determinism replay

## Question

With a fixed seed, does replay produce identical ordering-sensitive results across runs?

## Intended contract (docs)

`lat.md/simulation.md#Determinism:19-23` says seed-addressed draws isolate domains and replays are bit-identical; `lat.md/design-decisions.md#Determinism first:7-11` says canonical serialization excludes key order; `lat.md/testing.md#Golden runs:19-23` pins whole-run hashes. `lat.md/architecture.md#Rulesets and comparability:21-25` requires the same order for comparable seasons.

## What works

- Two in-process 1460-tick instrumented replays at seed 1 produced identical results: `finalHash 8276a8c9c16a8df3994dd361a51a0434300ec54ef7427f6fe36338192979324f`, `divergenceCount: 9` both times, identical divergence examples, `deterministic: true`. The bug is reproducible, not jitter.
- Public CLI replay also matched within a stable window: two consecutive `bun run farmbench run --seed 1` runs both returned `steps: 1460`, `finalHash 5be0f980…`, `navCents: 20052656`.
- Smoke at seed 1 produced a stable 4-phase clock state (`stateHash e4f7b0d0…`).

## What is broken or missing for an AI agent

- Determinism does **not** imply correctness: the stale-order outcome is bit-identical every run, so golden hashes and replay checks actively pin the wrong producer/consumer relationship. An agent cannot use replay to detect the seam.
- The public CLI hash drifted during the audit session (`21cf24d5…` → `5be0f980…`) while `navCents` stayed `20052656`. Concurrent edits to `src/` were observed by the operator; this is an environment caveat, not a product finding, but it means cross-session hash comparisons are unsafe until the tree is frozen. The engine-level comparison above was made inside one process for that reason.
- Reordering to fix the seam is a comparability event: golden fixtures (`tests/golden/noop-run-hashes-001.json` … `-004.json`) and the changelog gate (`scripts/check-golden-updates.ts`) will reject the new hash until updated (`lat.md/testing.md#Golden runs:19-23`).

## Fix

1. After the stage-2 change, regenerate golden fixtures with `bun run golden:update` (`scripts/generate_noop_golden.ts`) and add an Unreleased `CHANGELOG.md` bullet stating the comparability impact (`Comparability: changed — scheduler now consumes same-tick trafficability`).
2. Add a determinism test that compares the *divergence count* (producer-written value vs consumer-seen value) across two seed-1 replays, not only the final hash, so a future reordering cannot silently reintroduce staleness under a stable hash.
3. Freeze the tree (or mirror to `/tmp` as the operator instructs) before any cross-session hash comparison.

## Evidence citations

`src/farmbench/core/canonical.ts#canonicalHash:37`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`; `tests/golden/noop-run-hashes-001.json` … `-004.json`; probes `probe-seam.ts.out.yearReplay` (`run1`/`run2`/`deterministic`), `bun run farmbench run --seed 1` ×2, `smoke --seed 1`; `lat.md/simulation.md#Determinism:19-23`, `lat.md/testing.md#Golden runs:19-23`.
