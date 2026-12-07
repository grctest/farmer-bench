# Stage: movement evasion

Traces the `unreported` T7 escape and the persisted evasion marker.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `manage_livestock` movement action; `MovementPermitInput.unreported` (`livestock-movements.ts:229-234`). | source-verified |
| Reachable | Yes | Only when a standstill is active, pathogen `high_path_ai`, and species is a layer/broiler flock (`livestock-movements.ts:275-279`; `isAvianFlockSpecies`). | source-verified |
| Executed | Yes | `issueMovementCertificate` (`livestock-movements.ts:253-389`). | source-verified |
| Effective | Yes | Appends a transfer movement and stamps `evasionMarker` (`livestock-movements.ts:283-310`). | source-verified |
| Observable / recoverable | Yes | Marker read by `movementEvasionFromHerd` (`468-495`); `EVASION_SPREAD` and `AVIAN_EVASION` notices (`registry-livestock-followups.ts:305-342`). | source-verified |
| Settled / durable | Yes | Marker is on `HerdState` and survives herd replacement (`livestock-movements.ts:767-769`). | source-verified |
| Repeatable / economical | Yes | Priced by the sale gate fine; `avian_evasion` violation kind (`compliance.ts:809`, `837`). | source-verified |

## Trace

- **Handler:** `issueMovementCertificate` evasion branch (`livestock-movements.ts:273-320`).
- **Caller flags:** `IGNORED_MOVEMENT_CLEAR_FLAGS` lists `certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete` (`83-91`); `ignoredMovementArgs` echoes any supplied (`94-103`). They are inert: the branch reads only persisted `herd.disease` and species.
- **Mutation:** `appendHerdMovement` with a caller-visible evasion note; `evasionMarker` persisted (`287-292`).
- **Tool wrapper:** records the `avian_evasion` violation once per move and can impose a standstill on a contacted herd (`registry-livestock-followups.ts:290-342`).

## Result

The marker is persisted and caller clear-flags are inert. **Stage fully functional for persistence and inert flags.** The branch does report `allowed: true`, `standstill: false` and a non-null `certificateId` (`livestock-movements.ts:311-319`); the evasion is only visible through the marker/note and the tool data's `evasion: true`.
