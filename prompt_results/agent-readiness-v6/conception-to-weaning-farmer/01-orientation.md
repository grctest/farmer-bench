# Stage 1 — Orientation

Public tools: `get_herd_status`, `get_observation`,
`manage_livestock action=inspect|growth_curve|reserves`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night/scheduler | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_herd_status` (`foundation.ts:135-139`), detail herd/cohort/individual, cursor/limit capped 25 | livestock domain | reserves report, BCS trend, dam-side dystocia (`damSideDystociaRisk` at `foundation.ts:358`), colostrum/mineral/withdrawal/standstill status, `calvingDue` (`observe-views.ts:2521-2540`) | read | herd/cohort/individual seams | alerts incl. sale blocks (`WITHDRAWAL_ACTIVE` etc. named in tool description) | none | SV — pass |
| Exposed | `manage_livestock` actions `inspect/growth_curve/reserves` (`registry-livestock.ts:3272-3273` action table; depth handler `registry-livestock-depth.ts:191-208`) | requires livestock ownership (`livestock.ts:91` description) | growth curve / reserve reads from persisted herd | read | — | age/weight/reserve coverage | none | SV — pass |
| Reachable | livestock tools unlock after ownership: `availableToolsForState` livestock-only set includes `schedule_sync_protocol`, `sell_product`, `send_to_processing`, etc. (`registry.ts:732-742,760-762`); `manage_livestock` family gated by domain prerequisite | no ownership ⇒ hidden | rejections name enabling tool (handler descriptions) | — | — | unlock is state-derived, not caller-forged | — | SV — pass |
| Observable | paging does not hide blocks | detail pages capped 25 with cursor (`foundation.ts:139,248`) | herd-level withdrawal/standstill/quarantine/clinical flags are herd-row fields, not page-dependent | Night writes `clinicalSick` (`livestock-tick.ts` via `deriveClinicalSick`) | movements/treatments | sale-gate codes surfaced with days/ticks remaining via gate result (Stage 6) | — | SV — pass |
| Effective | gestation/rebreeding visibility | — | `breeding {status, daysBred, species}`, `daysSinceBirth`, `lastFarrowing*` on herd seam | Night advances (Stage 3) | — | `calvingDue {dueDay, dueYearIndex?, forecastOnly?}` | — | SV — pass |

## Trace

Orientation reads consume the same persisted seams the Night tick and sale
gate consume (reserves, movements, treatments, breeding, colostrum), so
readouts cannot be talked past gates by caller labels — caller clear-flags
are explicitly listed as ignored in movement handling
(`lat.md/livestock-systems.md:105`, source-verified design note; engine
constants in `livestock-movements.ts`).

**Stage verdict: Fully functional (source-verified).** Runtime not re-probed.
