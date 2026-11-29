# Stage 4: calving (conception-to-weaning, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `manage_livestock action=assist_birth` (`jack|vet|section`) | `tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock` | final-week assist window | source-verified |
| Effective | `dystociaAtCalving`, `damSideDystociaRisk` | `engine/livestock-husbandry.ts`, `engine/care.ts` | sire/dam risk, calf loss, dam health | source-verified |
| Executed | `advanceHerdForTick` | `engine/livestock-tick.ts` | birth/death movement rows, newborn records by detail level | source-verified |
| Observable | due/risk alerts before assist window closes | `buildObservation`, `noticeEnablingTool` | non-destructive retry | source-verified |

## Trace

Assisted calving routes through `assistBirthLivestock` with jack/vet/section methods and fees, gated to the final-week assist window; risk is derived from persisted sire/dam inputs via `dystociaAtCalving` and `damSideDystociaRisk`. `advanceHerdForTick` settles birth/death movement rows and newborn records, and observation publishes due/risk alerts before the window closes. Unassisted calving uses the same persisted risk inputs. No C-finding is specific to this stage.

Finding link: none (see [C-01](../findings-and-fixes.md#c-01--mortalitycheck-is-a-compatibility-stub-not-the-mortality-engine) for the death-engine authority).
