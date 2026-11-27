# Stage 3: Controls — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

Discovery of species targets, crop coverage, cost and efficacy for exclusion, netting, repellent and rodent profiles before installation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `install_wildlife_control` (`M/A/E`), `get_wildlife_status` (`*`) | source-verified |
| Provider schema / fallback / aliases | Closed keys `controlId`/`control_id`, `fieldId`/`field_id` | source-verified |
| Dispatcher validation | `isWildlifeControlId` gates installation only | source-verified |
| Handler | Installation result returns `targets: WILDLIFE_CONTROLS[controlId].targetIds` after purchase | source-verified |
| Engine mutation | Profiles are static constants; no discovery mutation | source-verified |
| Scheduler / Night caller | `WILDLIFE_CONTROLS` drives `controlEfficacy`, `wildlifeTreatmentDecision` and suppression in Night damage | source-verified |
| Persisted state / invariants | Profiles are not state | source-verified |
| Observation / alert | No public read publishes the profile table (targets, cost/acre, efficacy, persistence, habituation) before purchase (L-62-3) | source-verified |
| Ledger / NAV / scoring | Cost is revealed only in the installation result/ledger | source-verified |

## Positive path

After installing a control, the agent learns its targets and sees an economic-threshold decision in the result.

## Negative / guard path

Before spending, the agent cannot enumerate valid `controlId`s, their target species, per-acre cost or efficacy from any read tool; it must guess ids or rely on prompt prose (L-62-3).

## Exact source citations

- src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS#WILDLIFE_PROFILES#isWildlifeControlId#controlEfficacy#wildlifeTreatmentDecision
- src/farmbench/tools/registry/wildlife.ts#install_wildlife_control#get_wildlife_status

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **L-62-3 (Low)** — control profiles are not discoverable pre-purchase.
