# Fail-fast invariant farmer — audit report set

Prompt: `prompts/extra-prompts/integrity/01-failfast-invariant-farmer.md`
Repo: `/workspace/farmer-bench`
Run persona: an AI agent playing one 365-day season through the public tool surface (fixed seed, `--seed 1` posture).
Date: 2026-12-18.

## Operator constraints honoured

- No tests, test suites, benchmarks or long season simulations were run. Compute was limited.
- The audit is static and read-only: docs and source were read, symbols and callers were traced with grep. No source file was modified.
- No live model provider was invoked.
- Where the prompt asks for a fixed-seed `--seed 1` dispatcher probe, this set cites the file/symbol live-caller chain instead, which the prompt explicitly allows as the other accepted evidence form. No probe result is claimed.
- Reading scope: root `README.md` plus the non-test `lat.md` docs only; `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not used as evidence.

## Verdict in one paragraph

The invariant hub is real, enormous and genuinely live on three boundaries: every mutating tool commit, every persisted snapshot read, and the Night-close tick (plus the pre-check that validates the Night settlement output on the next advance). It is not cosmetic. The weaknesses are at the edges of that guarantee: the full hub is skipped on three of four ticks per day and the `FARMBENCH_VALIDATE=always` opt-in is not wired into CLI/season runs; the season attempt scores and seals its terminal state without a final hub check; a hub failure at the tool boundary is attributed to the agent as `VALIDATION_ERROR` instead of a harness fault; and several documented seams (canonical envelopes, notice dedup, strict persisted parsing, grid checksum on resume, `restoreRun`) are published but not live on the production path.

## Deliverables

| File | Stage (prompt §3) | Content |
| --- | --- | --- |
| [`01-orientation.md`](01-orientation.md) | 1 | Observation tools, enabling-tool hints and the tool surface before mutation |
| [`02-tool-commit-boundary.md`](02-tool-commit-boundary.md) | 2 | The dispatcher's post-handler commit gate |
| [`03-night-tick-boundary.md`](03-night-tick-boundary.md) | 3 | Four-phase clock, `runTick`, Night settlement and the validation cadence |
| [`04-canonical-envelope.md`](04-canonical-envelope.md) | 4 | `toCanonical` / `parseCanonicalEnvelope` and the real persistence contract |
| [`05-persisted-read-boundary.md`](05-persisted-read-boundary.md) | 5 | Snapshot reads, opening state, restore paths, grid snapshots |
| [`06-delegated-validators.md`](06-delegated-validators.md) | 6 | Which domain validators the hub actually invokes and when |
| [`07-fail-fast-enforcement.md`](07-fail-fast-enforcement.md) | 7 | Abort vs. notice, error typing and attribution |
| [`08-evidence-settlement.md`](08-evidence-settlement.md) | 8 | What a fixed-seed 365-day year would prove, and what is missing |
| [`findings-and-fixes.md`](findings-and-fixes.md) | §6 | Severity-ranked findings with file/symbol fixes |

## Findings summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | — |
| High | 3 | HUB-01, HUB-02, HUB-03 |
| Medium | 3 | HUB-04, HUB-05, HUB-06 |
| Low | 4 | HUB-07, HUB-08, HUB-09, HUB-10 |

The complete finding records, including evidence chains and fixes, are in [`findings-and-fixes.md`](findings-and-fixes.md).

## Method

1. Read the four focus docs (`invariants.md`, `state-model.md`, `error-model.md`, `engine-support.md`) first, then the rest of the in-scope docs and the root README.
2. For every helper the docs name, grep the live callers in `src/farmbench` and distinguish production callers from test-only or exported-only symbols.
3. Trace each mutation boundary to its gate: dispatcher commit, phase tick, persisted read, effects, scheduler, session creation and restore.
4. Record only findings that cite a file/symbol pair with a live-caller chain, per the runner brief.

## Evidence conventions used below

- `path#symbol` names a source symbol; `:line` gives the located line in the current tree.
- "live caller chain" means a production (non-test) import/call path, quoted as `A -> B -> C`.
- "No caller" means a grep of `src/` found only the definition (or only a test/export reference).
