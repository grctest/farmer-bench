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
