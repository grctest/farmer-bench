# Stage 4 — Breeding and health

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`manage_livestock action=breed/parturition/colostrum/treat/report_disease/standstill_status`, `give_colostrum` alias if registered, routine `castrate`/`tag_id` skill gates, herd-work weigh/drench where real.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | breeding/health actions mapped in `manageLivestock` followups/depth tables. | source-verified |
| Reachable | Species windows and state prerequisites gate each action. | source-verified |
| Executed | `giveColostrum`, `recordTreatment`, `advanceHerdDisease` mutate live state. | source-verified |
| Effective | Gestation/litter progression, colostrum timing, withdrawal and quarantine persist. | source-verified |
| Observable/recoverable | Reportable-disease standstills and withdrawal dates observable. | source-verified |
| Settled/durable | Treatment/paid procedure costs post once; records bounded by invariants. | source-verified |
| Repeatable/economical | Seeded outcomes; caller `skill` ignored by `applyRoutineProcedure`. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_livestock` breed/parturition/colostrum/treat/report_disease/standstill_status; `give_colostrum` alias; routine castrate/tag_id.
- **Registration and availability predicate:** `MANAGE_LIVESTOCK_ACTIONS` and followups/depth action tables; species windows from `BREEDING_WINDOWS`.
- **Handler:** `manageLivestockFollowups` and `manageLivestockDepth` route actions; aliases normalized.
- **Engine mutation:** `giveColostrum`, `recordTreatment`, `advanceHerdDisease`, `applyRoutineProcedure` mutate live state.
- **Scheduler / Night caller:** `advanceHerdDisease` runs in the animals Night system; withdrawal/quarantine persist across ticks.
- **Persisted state and invariants:** `assertLivestock` bounds treatment and procedure records; skill state-derived.
- **Observation / alert:** Standstill/withdrawal notices with enabling tools.
- **Ledger / NAV / settlement:** Paid procedures and treatments post once to ledger/cash.

Exact source symbols: src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS; src/farmbench/engine/livestock-nutrition.ts#giveColostrum; src/farmbench/engine/livestock-health.ts#recordTreatment; src/farmbench/engine/livestock-disease.ts#advanceHerdDisease; src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure.

## Positive path

Breed a gilt, observe parturition, give colostrum in window, treat with withdrawal and confirm the standstill gate blocks an early sale.

## Negative / guard path

Pass `skill: 99` for castration from a low-skill state or report a disease with forged evidence; assert state-derived gates still apply with unchanged cash.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
