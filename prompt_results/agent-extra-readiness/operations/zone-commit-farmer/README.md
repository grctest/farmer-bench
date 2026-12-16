# Zone-commit farmer — agent-readiness audit

Lens: per-zone effects compose exactly once into the whole-field multiplier. Persona: an AI
agent completing zones of a field work order and retrying a commit on a fixed-seed run through
the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Zone commits are idempotent, proportional and compose to the
legacy multiplier at 100%, and the rollup cache is invalidated once per committed zone. An
incomplete-zone commit is refused with a `TypeError` (a harness fault at the tool boundary),
and the live caller commits each zone twice (idempotently).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Zone progress and coverage note are visible. |
| 2 | Zone factor | [02-zone-factor.md](02-zone-factor.md) | `zoneFactor = legacy^fraction`, normalized for headland. |
| 3 | Completion | [03-completion.md](03-completion.md) | `applyZoneCompletion` folds one zone, C/D-E split. |
| 4 | Idempotency | [04-idempotency.md](04-idempotency.md) | Committed zone returns unchanged state. |
| 5 | Partial coverage | [05-partial-coverage.md](05-partial-coverage.md) | Incomplete zone refused, but as a `TypeError`. |
| 6 | Composition | [06-composition.md](06-composition.md) | Product of factors equals the whole-field factor. |
| 7 | Spatial health | [07-spatial-health.md](07-spatial-health.md) | Rollup cache bumped once per pass. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Composition and idempotency have committed tests. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
