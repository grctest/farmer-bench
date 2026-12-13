# Stage 5 - Uniqueness

## Contract

Duplicate ids must be collapsed without losing distinct alerts.

## What works (source-verified)

- The prompt-level `selectPromptAlerts` sorts by severity then id and filters
  by a `seen` id set, so the highest-severity row for an id survives and exact
  duplicates are dropped (`src/farmbench/providers/prompt.ts:277-293`).
- `byId` is a deterministic code-unit comparison, so equal-id rows sort
  adjacently and collapse predictably (`observe-alerts.ts:4082-4087`).

## What is broken or missing

- **A-01 (Medium):** the `Observation.alerts` surface itself performs no
  de-duplication. `buildObservation` concatenates four groups and sorts
  (`engine/observe.ts:3964-3972`); nothing asserts id uniqueness, and there is
  no invariant for alert ids (unlike notices, `state/invariants.ts:1299-1302`).
  A duplicate id from two feeds remains twice in `get_observation` output and
  in any consumer that counts or hashes the list.
- When duplicates carry different messages or enabling tools, the prompt keeps
  the first after severity sort; the observation keeps both, so the tool and
  prompt surfaces disagree.

## Evidence

| Claim | Source |
| --- | --- |
| Prompt dedup | `providers/prompt.ts:277-293` |
| No observation dedup | `engine/observe.ts:3964-3972` |
| Deterministic id order | `observe-alerts.ts:4082-4087` |

Observed duplicate rate in a seeded run: **not re-probed**.
