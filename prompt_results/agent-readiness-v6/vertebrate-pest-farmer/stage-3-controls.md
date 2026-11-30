# Stage 3: Controls — vertebrate-pest-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `WILDLIFE_CONTROLS` published in observation/status | source-verified |
| Reachable | Available before install | source-verified |
| Executed | Static profile read | source-verified |
| Effective | Species targets, crop coverage, cost, efficacy disclosed | source-verified |
| Observable | Profiles in `buildObservation` | source-verified |
| Settled | No cash at read time | source-verified |
| Repeatable | Deterministic profiles | source-verified |

## Trace (source-verified)

Control profiles are published through observation and the status read (prior hidden-catalogue gap closed), so an agent can compare species targets, coverage, cost and efficacy before installing.

## Positive path

An agent picks a control matched to the observed species.

## Negative / guard path

No profile is caller-forgeable; stale controls are pruned at install.

## Exact source symbols

- `engine/wildlife.ts#WILDLIFE_CONTROLS`
- `engine/observe.ts#buildObservation`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: No new-export symbol is wildlife-specific; re-verified authorities are `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` and `src/farmbench/engine/wildlife.ts#freshWildlifeObservation`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/systems.ts`. Historical stage analysis above is retained; no runtime probe was run.
