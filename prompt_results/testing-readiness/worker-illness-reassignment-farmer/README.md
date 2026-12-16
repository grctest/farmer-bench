# Worker illness and reassignment - testing-readiness record

Prompt: `prompts/testing_prompts/04-worker-illness-reassignment-farmer.md` (file 4 of 15).

## Fixed scenario

| Knob | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (the only ruleset) |
| Opening | canonical `standard` opening (`opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days (one crop year) |
| Crew | at least two employed hired hands, so a reassignment target exists |

Onset for seed 1 was **not computed**: FarmBench requires Bun and this environment has only Node, so no run was executed. The draw is fully deterministic and reproducible with the formula below.

## Evidence labels

- **source-verified** - read in the cited symbol this session.
- **not-probed** - deterministic but not executed here.
- **historical** - from `CHANGELOG.md`.

## Documents

| Document | Covers |
|---|---|
| [continuity-path.md](continuity-path.md) | onset, availability, reassignment, recovery, observation, invariants |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with positive/negative regression scenarios |
