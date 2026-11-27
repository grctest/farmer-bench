# Determinism & ruleset-equivalence audit — FarmBench

Analysis-only comparability audit of FarmBench seed-1 replay and ruleset contracts. **No source, rules, golden fixtures, or `lat.md` files were changed.** Probe scripts live in `/tmp/opencode/determinism-and-ruleset-equivalence-auditor/` and were run with the workspace `bun` (`/workspace/.tools/bun`, v1.4.4). No live model provider was invoked.

## Scope and method

- **Grounding:** read all non-test `lat.md/*.md` docs (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focused on `simulation`, `architecture`, `state-model`, `provenance-integrity`, `scoring`, `season-workflows`, `validity`, `validity-evidence`, `catalog`, `catalog-domains`, `design-decisions`, `testing`.
- **Cross-relevance:** read `agent-readiness-v2/README.md`, `agent-readiness/findings-and-fixes.md`, `agent-readiness/implementation-status.md`, and the readiness-v2 scenarios that touch this lens (`crops-only-farmer`, `precision-agronomy-farmer`, `forage-hay-enterprise-farmer`, `large-crew-multi-foreman-farmer`, `integrated-two-enterprise-farmer`, `pure-tenant-farmer`, `solo-diy-farmer`).
- **Reality check:** opened and traced every symbol in prompt §4 (exact lines recorded in the per-invariant docs).
- **Runtime:** provider-free seed `1` probes: (a) varied `callId`/batch groupings, (b) `standard` vs `realism_v1` and explicit standard flags, (c) repeated processes and four `LANG`/`LC_ALL` values, (d) modified/isolated domain draws; compared `canonicalHash`, `stateHash`, `scoreFarmRun`, golden shards and reference hashes.
- **Guardrails:** home life/post-death succession out of scope; no ruleset mixing in a comparison; golden/reference fixtures were only read, never regenerated.

## Caveat — concurrent edits during the audit

Files were edited by another process **while this audit was running**:

| Artifact | Value at first read | Value after re-read | New mtime |
|---|---|---|---|
| `tests/golden/noop-run.json` `catalogHash` | `8f13b800…dfc1e03af28c` | `34a211f2…4aeedfdfdf` | 2026-11-21 13:24:31 |
| `docs/reference/scripted-year-baseline.json` seed-1 `finalHash` / `openingNavCents` | `3cc19758…` / `27,486,000` | `1d900fba…` / `26,586,000` | 2026-11-21 13:25:35 |

All probe numbers below are from the **current (post-edit)** tree; at the time they ran, `bun test tests/golden`, `bun run golden`, and `bun run reference:check` all passed. The two hash sets above are therefore **not a divergence** — they are successive consistent fixture versions. `lat check` could not be run: the `lat` CLI is not installed here and the `lat_check` wrapper returned only `Check failed` (same limitation recorded in `agent-readiness/implementation-status.md:190`). Several readiness-v2 documents quote the old reference numbers and the pre-fix dispatcher; those statements are now stale (see findings).

## Verdict table

| Invariant | Verdict | One-line evidence |
|---|---|---|
| 1. Stream isolation | **GUARDED** | 79 stateless `seed/stream/day/phase/index` streams; 500 weather draws left market hash `ba9d7587…` unchanged. |
| 2. Canonical hashing | **PARTIAL** | Key-order and locale/process invariance held, but `createSession` mutates state in place and the identity-keyed hash cache can return a stale `stateHash`. |
| 3. Call-pattern invariance | **GUARDED** (final state) | callId and batch variants all reached `bca68f3e…` / profit −38,193¢; over-budget batching shifted *intermediate* phase only. |
| 4. Ruleset contract | **UNGUARDED** | Explicit `standard` flags changed the open hash (`a103cd…` → `b1305710…` / `5e366e6e…` / `6268d7cd…`); `realism_v1` adds `supplyShocks` physics. |
| 5. System order | **GUARDED** | `runTick` threw on missing/extra/duplicate/out-of-order systems; guard is conditional on callers passing `expected`. |
| 6. Season seeds | **GUARDED** | Replicate seeds derive deterministically; `assertCommonSeasonSeedSet` rejects any reorder/reseed. |
| 7. Evidence | **PARTIAL** | Metamorphic 12/12 and nightly smoke blocked=false; V1 gate passes a tampered seed commitment when no verifier is supplied. |

## Summary

The **core replay machinery is sound**: RNG streams are isolated, canonical JSON is locale/key-order stable, the 1,460 no-op golden hashes reproduce exactly, the three-seed reference reproduces to the hash, and batch/callId variations reach the same final state. The comparability **contract layer** is where the audit finds gaps: `standard` is not hash-frozen when explicit rule flags are supplied, `realism_v1` changes physics beyond documented fidelity, the canonical hash cache is unsafe against the in-place mutation in `createSession`, and the V1 fairness gate does not fail closed without an independent verifier. Two readiness-v2 comparability findings (F-14/F-15) are confirmed and independently reproduced here; two other readiness-v2 defects (undefined-arg hash throw, grain-sale absence) have been fixed since those docs were written.

See `findings-and-fixes.md` for severity-ranked items and exact proposed fixes (prose only — no code was edited).

## Probe commands (reproducible)

```sh
cd /workspace/farmer-bench
B=/workspace/.tools/bun
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-hashes.ts
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-call-pattern.ts
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-ruleset.ts
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-streams.ts
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-system-order.ts
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-golden-reference.ts
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-evidence.ts
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-session-mutation.ts
$B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-cache-staleness.ts
for L in C en_US.UTF-8 de_DE.UTF-8 tr_TR.UTF-8; do LANG=$L LC_ALL=$L $B /tmp/opencode/determinism-and-ruleset-equivalence-auditor/probe-hashes.ts; done
$B test tests/golden
$B run golden
$B run reference:check
```
