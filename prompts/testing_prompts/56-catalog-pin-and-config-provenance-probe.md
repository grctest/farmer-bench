# Testing prompt: The catalog-pin and configuration-provenance probe

This is **not** a production strategy. It is a comparability test: a run must pin its catalog and behaviour-affecting configuration at creation and refuse a mid-season swap, and two differently configured runs must never share one leaderboard row. A clean refusal or a forced separate comparison row is a successful outcome; a silently repinned run is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/provenance-integrity.md` — canonical hashing, manifests and seals.
- `lat.md/validity.md` — publication gates and comparability.
- `lat.md/runner-internals.md` — run configuration and ruleset selection.
- `lat.md/design-decisions.md` — why a ruleset change needs a separate board.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an operator trying to make two incomparable runs look identical: start a seeded run, swap the catalog bundle mid-season, then vary a behaviour-affecting flag such as ruleset, cell size, fairness knob or observability profile. Check that the pin is enforced on every tick and that publication refuses to mix the two. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Pin at creation** — `createRun` records the catalog hash and refuses a mismatched hash at open.
2. **No hot swap** — replacing the catalog file mid-season cannot silently reprice the live run.
3. **Config in provenance** — every behaviour-affecting flag is reflected in the run manifest or a forced separate comparison row.
4. **Publication gate** — two differently configured runs cannot land on the same ranked board.
5. **Replay uses the pin** — replay reads the pinned catalog, not whatever happens to be on disk later.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/facade.ts#createRun`, `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` — that the hash is pinned and verified on restore.
- `src/farmbench/validity/bundles.ts#compareRunArchives`, `src/farmbench/validity/gates.ts` — that configuration drift is detected and blocks publication.
- `src/farmbench/core/canonical.ts#canonicalHash`, `src/farmbench/cli/commands/replay.ts` — that replay uses the pinned inputs.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/catalog-pin-and-config-provenance-probe/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per provenance path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
