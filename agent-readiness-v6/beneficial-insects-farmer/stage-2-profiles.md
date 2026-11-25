# Stage 2: Profiles — beneficial-insects-farmer

## Stage verdict

Not functional for pre-spend discovery (source-verified)

## Scope

Whether an agent can discover each beneficial's target pests, efficacy, cost, persistence, species/crop fit and trade-offs before spending.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No dedicated profile-read tool exists; `release_beneficials` and `manage_greenhouse` are the only beneficial-related entries | source-verified |
| Provider schema / fallback / aliases | `beneficialId`/`beneficial_id`/`beneficial` accepted by mutation tools; no output schema for profiles | source-verified |
| Dispatcher validation | `isBeneficialId` gates mutation only | source-verified |
| Handler | `release_beneficials` reads `BENEFICIAL_PROFILES[beneficialId].targetPestIds[0]` for a reported suppression; `manage_greenhouse` defaults unknown ids to `lady_beetle` | source-verified |
| Engine mutation | None from discovery | source-verified |
| Scheduler / Night caller | Profiles feed `fieldPestSuppression` and `beneficialSuppression` in Night quality | source-verified |
| Persisted state / invariants | Profiles are static constants, not state | source-verified |
| Observation / alert | No observation publishes cost per acre, efficacy, persistence days or target guilds | source-verified |
| Ledger / NAV / scoring | Price is only revealed after a purchase posts cash | source-verified |

## Positive path

After buying a release, the result reports `costCents` and a suppression for the first target pest; greenhouse `status` reports the release counter.

## Negative / guard path

Before spending, the agent has no tool-side list of valid ids, targets, cost or persistence; `manage_greenhouse action=beneficials` silently substitutes `lady_beetle` for an invalid id, so a mistyped id still spends cash (M-61-2).

## Exact source citations

- src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES#isBeneficialId
- src/farmbench/tools/registry/field-work.ts#release_beneficials
- src/farmbench/tools/registry/greenhouse.ts#manage_greenhouse
- src/farmbench/engine/agronomy.ts#fieldPestSuppression

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-61-2 (Medium)** — profile discovery gap.
