# Stage 2: Profiles — beneficial-insects-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `BENEFICIAL_PROFILES` published in observation | source-verified |
| Reachable | Available with any observation read | source-verified |
| Executed | Static catalog-derived profile read | source-verified |
| Effective | targetPestIds/efficacy/cost/persistence/species-crop fit disclosed | source-verified |
| Observable | Profile table in `buildObservation` | source-verified |
| Settled | No cash at read time | source-verified |
| Repeatable | Deterministic static profiles | source-verified |

## Trace (source-verified)

Profiles carry target guilds, efficacy, cost, persistence and crop fit; `beneficialTargetsCrop` gates incompatible paid releases before any charge. The prior M-61-2 (no discovery) is closed.

## Positive path

An agent compares efficacy/cost/persistence before spending.

## Negative / guard path

An incompatible beneficial is refused by `beneficialTargetsCrop` before charging.

## Exact source symbols

- `engine/beneficials.ts#BENEFICIAL_PROFILES#beneficialTargetsCrop`
- `engine/observe.ts:300`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
