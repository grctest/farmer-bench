# Stage 3: Controls — vertebrate-pest-farmer

## Stage verdict

Fully functional (source-verified); prior hidden-catalogue finding closed.

## Scope

Discover species targets, crop coverage, cost and efficacy for exclusion, netting, repellent and rodent profiles before installation.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Control profiles published in observation and status | source-verified |
| Reachable | Discoverable without purchase | source-verified |
| Executed | Read-only projection | source-verified |
| Effective | `WILDLIFE_CONTROLS` is the same authority used by installation and `wildlifeTreatmentDecision` | source-verified |
| Observable | Targets, cost/acre, efficacy and payback disclosed | source-verified |
| Settled | No direct settlement | source-verified |
| Repeatable | Stable | source-verified |

## Positive path

An agent compares targets, cost and efficacy and selects a control matched to observed species.

## Negative / guard path

Unknown control ids refused at install; no caller-supplied efficacy accepted.

## Exact source citations

- src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS#WILDLIFE_PROFILES#wildlifeTreatmentDecision
- src/farmbench/engine/observe.ts (control profile projection)

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
