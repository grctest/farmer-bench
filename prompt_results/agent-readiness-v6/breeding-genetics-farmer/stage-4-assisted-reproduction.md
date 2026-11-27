# Stage 4 — Assisted reproduction (breeding and genetics farmer)

**Stage verdict: Partially functional.** Sync protocols, timed AI and embryo transfer are live with protocol IDs, breedable/open-herd prerequisites, costs, seeded success, donor-genotype stamping and a Night caller. Protocol alerts omit an enabling tool. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `schedule_sync_protocol` | protocol id, herd, AI day | `advancedReproductionToolEntries` `src/farmbench/tools/registry/advanced-reproduction.ts` | `scheduleSyncProtocol` `src/farmbench/engine/advanced-reproduction.ts:150`; `breedable` gate | `advanceReproductionNight` :214 resolves pending AI | `advancedReproductionAlerts` :431 | source-verified |
| `transfer_embryo` | donor/recipient ids | same registry | `transferEmbryo` :314; `donorGeneticsStamp` :288 | ledger fee posted; pregnancy carries donor stamp | BG-07 closed | source-verified |
| `manage_livestock action=breed method=ai` | action alias | husbandry layer | conception probability from `livestock-ration.ts#conceptionProbability:467` | Night pending resolution | — | source-verified |

## Complete trace

`transferEmbryo` verifies distinct donor/recipient herds, species compatibility (`breedable`) and cash, derives the donor's ledger genetics through `resolveCalvingGenetics`, stamps `donorGenetics`/`embryoDonorGenetics` onto the pregnancy, and posts a state-derived fee. Duplicate protocol/transfer ids are refused through canonical ids. `advanceReproductionNight` resolves pending timed AI on the due day with seeded outcomes. `conceptionProbability` consumes semen/heat/tank inputs from state rather than caller labels.

BG-16: `advancedReproductionAlerts` emits `repro:<protocol.id>` events with `message` and `severity` but no `enablingTool`, so an overdue timed-AI notice does not name the tool that resolves it.

## Findings raised in this stage

- **BG-16 (Low):** no `enablingTool` on timed-AI alerts.
