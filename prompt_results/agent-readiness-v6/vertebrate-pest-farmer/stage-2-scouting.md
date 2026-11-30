# Stage 2: Scouting — vertebrate-pest-farmer

## Stage verdict

Partially functional (Medium M-62-1)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `scout_wildlife` with `fieldId`/`field_id` aliases | source-verified |
| Reachable | Cash fee, field prerequisite | source-verified |
| Executed | `recordWildlifeObservation` appends bounded record + creates seam | source-verified |
| Effective | Standard fee charged; isolated `wildlife` RNG; bounded noise | source-verified |
| Observable | Observation returned with bounds | source-verified |
| Settled | Fee posted via ledger | source-verified |
| Repeatable | Record cap + unique ids | source-verified |

## Trace (source-verified)

`recordWildlifeObservation` charges the standard fee, draws bounded noise from the isolated `wildlife` stream and appends a capped, uniquely-idenfitied observation. It creates `field.wildlife` unless all values are zero — the opt-in that activates hidden damage.

## Positive path

A scouted field yields a bounded observation and a freshness stamp.

## Negative / guard path

An all-zero observation leaves the seam absent; a nonzero one activates latent damage (M-62-1).

## Exact source symbols

- `engine/wildlife.ts#recordWildlifeObservation#wildlifeObservation`
- `core/rng.ts#RNG_STREAMS`
- `tools/registry/wildlife.ts#scout_wildlife`

## Stage finding

**M-62-1 (Medium):** paid scouting creates the damage seam.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) M-62-1 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: No new-export symbol is wildlife-specific; re-verified authorities are `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` and `src/farmbench/engine/wildlife.ts#freshWildlifeObservation`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/systems.ts`. Historical stage analysis above is retained; no runtime probe was run.
