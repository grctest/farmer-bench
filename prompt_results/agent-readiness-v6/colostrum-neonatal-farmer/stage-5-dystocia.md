# Stage 5: Dystocia — colostrum-neonatal-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `manage_livestock action=assist_birth` with aliases | source-verified |
| Reachable | Dam/gestation/calving prerequisites | source-verified |
| Executed | `dystociaAtCalving`/`advanceGestation` | source-verified |
| Effective | Method costs, operator skill, seeded losses, dam/calf outcomes once | source-verified |
| Observable | Dam-side risk in `herdStatus` | source-verified |
| Settled | Birth/death records posted once | source-verified |
| Repeatable | Gestation year-aware | source-verified |

## Trace (source-verified)

Assisted and automatic calving use consistent `dystociaRisk`/`damSideDystociaRisk` (CN-E closed); seeded losses and method costs produce dam/calf outcomes recorded once.

## Positive path

An assisted high-risk calving records one live birth and one dam outcome.

## Negative / guard path

A low-risk calving needs no assistance and records no charge.

## Exact source symbols

- `engine/livestock-husbandry.ts#dystociaAtCalving`
- `engine/livestock-ration.ts#dystociaRisk`
- `engine/livestock-breeding.ts#advanceGestation#advanceHerdGestation`
- `tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
