# Stage 2: Profiles — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Discovering each beneficial's targets, efficacy, cost, persistence, species/crop fit and trade-offs before spending.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Catalogue authority | `BENEFICIAL_PROFILES` with lady_beetle, lacewing, parasitic_wasp, predatory_mite | source-verified |
| Published fields | `buildObservation` maps id, `targetPestIds`, `efficacy`, `costCentsPerAcre`, `persistenceDays` | source-verified |
| Crop fit | `beneficialTargetsCrop` and `cropRelevantPestIds` gate releases against `PEST_PROFILES[].cropIds` | source-verified |
| Handler enforcement | Field and greenhouse handlers reject `INCOMPATIBLE_BENEFICIAL` before any charge | source-verified |
| Provenance | `beneficialProvenanceId` ties each band to the provisional register | source-verified |
| Trade-offs | Efficacy/cost/persistence are published; no explicit trade-off prose is projected | source-verified |
| Ledger / NAV | No posting at discovery | source-verified |

## Positive path

An agent compares efficacy × persistence per acre, checks crop fit via the same gate the handler uses, then chooses an organism.

## Negative / guard path

An incompatible organism is refused before cash is posted. The public catalogue omits a textual trade-off description, so agents must infer trade-offs from numeric bands; this is a minor friction, not a dead capability.

## Exact source citations

- src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES#beneficialTargetsCrop#cropRelevantPestIds#beneficialProvenanceId
- src/farmbench/engine/pests.ts#PEST_PROFILES
- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open; prior M-61-2 (no profile discovery) is closed in current source.
