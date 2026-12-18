# Determinism and ruleset-equivalence auditor - testing-readiness record

Prompt: `prompts/testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md`.

## Scenario

- Fixed seed `1`; audit replay identity under varied call patterns (`callId`, batching), a legacy record that omits the ruleset id, repeated processes/locales, and domain-draw isolation.
- Evidence labels: **runtime-probed** (this session, Bun 1.4.5 on the current tree), **source-verified** (`file:symbol`), **committed-artifact** (docs/reference), **historical** (prior report used as a lead only).
- No live model provider was used. No test suite, golden suite or benchmark script was run.

## Documents

| Document | Covers |
|---|---|
| [streams-and-hashing.md](streams-and-hashing.md) | RNG stream isolation, canonical hashing, call-pattern invariance, entry-path identity |
| [ruleset-and-season-contract.md](ruleset-and-season-contract.md) | sole ruleset, spatial defaults, system order, season seed commitment, version pins |
| [evidence-and-gates.md](evidence-and-gates.md) | metamorphic coverage, nightly harness, V1-V13 gates, calibration blockers |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | what was run, what was only read, commands |

## Overall verdict

**Guarded.** The determinism contract holds on every axis probed this session:
two separate processes (one under `LC_ALL=C`, one under `LC_ALL=tr_TR.UTF-8`)
produced byte-identical canonical hashes and final state hashes; three call
patterns (plain, distinct `callId`s, batched read+advance) ended in the same
state hash; a legacy record without `runConfig.rulesetId` produced physics
identical to a `realism_v1` record after a phase; and `runTick` refuses a
reversed, missing or duplicated system set. `resolveRunConfig` always stamps
`realism_v1` with 1 m zones+grid and individual livestock detail, and
`assertCommonSeasonSeedSet` rejects a reseeded/reordered seed set.

Remaining notes are bookkeeping-level: two `localeCompare` orderings (neither
reaches hashed state), the documented `marketRhythm` entry-path stamp, the
year-blind base weather draw, and a 24-tick golden canary. None changes a
published score.

## Technical vs economic result

- Technical: determinism and ruleset equivalence are enforced by construction
  (stateless seed-addressed draws, UTF-16 code-unit key ordering, exact system
  set/order assertion, one committed ruleset).
- Economic: not applicable - this is a comparability audit, not a strategy.
  The one economic caveat is that cross-year weather identity (same day, next
  year) means multi-year runs replay weather rather than re-drawing it, which
  matters to multi-year strategy comparisons, not to within-year determinism.
