# Canonical-replay farmer — readiness audit index

Scope: one narrow systems lens — **do canonical hashes, sealed manifests and replay frames stay live, observable and bit-identical?** The audit adopts a fixed-seed (`--seed 1`) agent persona, drives a 365-day season through the public tool surface, traces `canonicalHash` / `stateHash` / `buildFullReplayTimeline` / `verifyRunManifest` to their live callers, and re-runs the seed to compare hashes, frames and manifest bytes. It does not audit broad farm profitability, nutrient trees, marketing, livestock, or succession planning.

## Probe setup

All observed values below came from real commands/probes, not hand-authored values. The working `bun` is `/workspace/.tools/bun`; every command prefixes `export PATH="/workspace/.tools:$PATH"`. Each probe used a dedicated `FARMBENCH_DATA_DIR` under `/workspace/.opencode-probe10` (the `/tmp` tmpfs is 200 MB and filled during an early SQLite attempt). **No `src/`, `tests/`, `lat.md/`, or other code was modified; nothing was committed.** Other processes were concurrently editing `src/` and writing sibling `agent-extra-readiness/integrity/` folders during the audit; all probes below parsed and completed without a transient-edit failure. A prior audit (`validity/publication-gate`) recorded terminal hash `718082a3…` / `navCents 21175513`; the live tree at probe time produced `21cf24d5…` / `20052656`, so findings cite the live-tree observations, not the stale reference value.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `stateHash e4f7b0d0…` |
| Fixed-seed re-run | `bun run farmbench run --seed 1` (twice, stdout to two files, `cmp`) | **byte-identical**; `steps 1460`, `finalHash 21cf24d5…`, `navCents 20052656` |
| Run persistence check | `find "$FARMBENCH_DATA_DIR" -type f` after the `run` above | data directory **did not exist** — `run` writes no run artifacts |
| CLI surface | `bun run farmbench --help` | `replay <dir>`, `timeline <dir>`, `verify-run <dir>` all require a persisted run dir; no hash/frame/manifest-view tool |
| Hash identity / gap (probe A) | `bun /tmp/opencode/probe10-a.ts` | `canonicalHash = canonicalHashCached = stateHash = snapshot = 42f76096…` on the opening state; key-order independent; `buildObservation` keys contain **no hash**; no relevant agent tool beyond `get_observation`/`get_season_manifest`; `verifyRunManifest` returned `true` for a state whose invariants threw |
| Replay timeline content (probe A) | same | 6 entries, deterministic under shuffled input, `entriesHaveState: false` (log timeline, not state frames) |
| 1460-frame determinism + seal (probe C) | `bun /tmp/opencode/probe10-c.ts` | opening `fb1aed98…` → final `21cf24d5…`, 1460 frame hashes **bit-identical** across two seed-1 runs; sealing the same state twice gave equal `stateHash` but **different manifest bytes** (`createdAt ...24.159Z` vs `...24.185Z`) |
| Cache divergence (probe D) | `bun /tmp/opencode/probe10-d.ts` | after `createSession` mutated state in place, `stateHash` stayed `7952f8be…` while fresh `canonicalHash` became `fb1aed98…` — `cachedStale: true` |
| Provider-free season | `bun run farmbench season --season probe10 --provider mock --model mock --seed 1 --days 4 --runs 1` | exit 1, `season_report_failed`, `Invalid run result record: /score/opening must NOT have additional properties …`; only `seasons/~probe10/manifest.json` + `progress.jsonl` written |
| Dead-helper scan | grep `src/ scripts/ tests/` for named symbols | `stepCursor`: definition only; `assertNoCatalogReferences`: tests only, no production caller |

The probes were run against the live tree; no tree mirror was needed because none of them hit a parse failure from a concurrent edit. (An earlier attempt to persist 1460 full-snapshot SQLite rows was abandoned when `/tmp` filled and Bun aborted; that attempt is not cited as evidence.)

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about canonical state hashes and replay through observation/tools.
2. [Canonical hash](02-canonical-hash.md) — `canonicalHash` serialization, version domain, and determinism.
3. [Facade hash](03-facade-hash.md) — `stateHash` delegation and the cached-path divergence.
4. [Replay timeline](04-replay-timeline.md) — `buildFullReplayTimeline`, frames, and what it actually reproduces.
5. [Manifest sealing](05-manifest-sealing.md) — `verifyRunManifest`, archive sealing, and domain-validity depth.
6. [Re-run probe](06-rerun-probe.md) — two `--seed 1` runs compared byte-for-byte.
7. [Domain-validity gap](07-domain-validity-gap.md) — hash-valid but domain-invalid state.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and where the pipeline stops.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `farmbench run --seed 1` persists nothing, so replay frames and sealed manifests are never produced by the public run command (F1).
2. **Critical** — facade `stateHash` can go stale against `canonicalHash` after `createSession` mutates state in place, via the identity-keyed cache (F2).
3. **High** — public `verifyRunManifest` checks the hash but not domain invariants; a hash-valid domain-invalid state verifies `true` (F3).

## Documentation grounding

Design intent read: the non-test `lat.md/*.md` docs covering provenance, hashing, persistence, validity, runner, engine, tools, CLI, seasons, providers, testing, and design decisions, plus root `README.md`. Per the scope guardrail, unrelated agronomy/animal domain docs were not audited; `plans/`, `deferred/`, `lat.md/tests/**`, and `lat.md/.cache/**` were excluded. Primary anchors: `lat.md/provenance-integrity.md#Canonical hashing`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/runner-internals.md#Replay timelines and perturbation`, `lat.md/persistence.md#Manifests and archives`, `lat.md/persistence-formats.md#Archives and bundles`, `lat.md/validity.md#Independent verifiers`, `lat.md/cli-and-operations.md#Verification depth`, `lat.md/design-decisions.md#Determinism first`, `lat.md/design-decisions.md#Immutable state`, `lat.md/design-decisions.md#Hash order`, `lat.md/simulation.md#Determinism`, `lat.md/state-model.md#Canonical envelopes`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/runner-scripts.md#Scripted farm driver`.
