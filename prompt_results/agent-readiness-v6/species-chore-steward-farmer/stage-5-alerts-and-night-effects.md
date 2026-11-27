# Stage 5: Alerts and Night effects — species-chore steward farmer

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

## Verdict
Technical support: **Partially functional** — the Night pass has live callers on owner-only and hired-crew farms; missed-chore notices are emitted but have no named consumer beyond generic notices.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Alerts vs status vs observation agree on due chores | `speciesChoreAlerts` `engine/species-husbandry.ts:450-510`; `observe-views.ts:2880`; status count `tools/registry/species-husbandry.ts:95` | source-verified | partial (count vs full alerts) |
| Night caller exists | `runNightDomainPasses` `engine/labor-system.ts:678-710` calls `advanceSpeciesChoresNight(next,clock)` `:701` | source-verified | pass |
| Both farm shapes run pass | owner-only `labor-system.ts:757-785` (`runNightDomainPasses` `:767`); crew path `:1256` | source-verified | pass |
| Litter decay / brooder expiry / health penalties at Night | `species-husbandry.ts:548-575` | source-verified | pass |
| Missed-chore notices | `uniqueNoticeId('NOTICE-SPECIES-MISSED-...')` `:587-597` | source-verified | emitted |
| Notice consumer | `SPECIES_CHORE_MISSED` only appears at `:595` (no dedicated alert projection) | source-verified | gap (Low) |
| Guard paths | `clock.phase!=='night' → state unchanged` `:539`; no-chore-herd unchanged `:545,603` | source-verified | pass |

## Complete trace
- **Tool/observation**: `get_observation` includes full chores alerts (`observe-views.ts:2880`) plus generic notices.
- **Night scheduling**: `createLaborSystem` `engine/labor-system.ts:719-1288` runs `runNightDomainPasses` only when `clock.phase==='night'` (`:727,766,1256`).
- **Engine mutation**: litter, brooder temp removal, health delta, bounded notices with unique IDs.
- **Persistence**: notices on `state.notices`; invariant checks in `engine/state/invariants.ts`.
- **Ledger/NAV**: no posting at Night (penalties are health/condition only) — verified from full body of `advanceSpeciesChoresNight`.
- **Finding**: F2 (Medium), F4 (Low).
