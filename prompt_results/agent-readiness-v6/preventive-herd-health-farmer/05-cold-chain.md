# Stage 5 — Cold chain

Persona question: trace `advanceHerdWorkNight`, `vaccineEfficacy`, `get_herd_status` and power status; verify outage warming, excursion thresholds, efficacy decay, first-use materialization, recovery after power returns and alert enabling tools.

**Stage verdict:** the Night cold-chain mechanic is live (Night caller verified) and the potency formula is state-owned; a programme-only powered farm nevertheless reports a synthetic perfect fridge (PHH-8). All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Night caller is live from `createLaborSystem` | `runNightDomainPasses` calls `advanceHerdWorkNight(next, clock, seed)` at `labor-system.ts` 547; invoked for owner-only farms at 628–634 and hired-labour path at 1174 — **PHH cold-chain Night-live resolved** | source-verified |
| Fridge target 4 C, excursion threshold 9 C | `VACCINE_FRIDGE_TARGET_C = 4`, `VACCINE_FRIDGE_EXCURSION_C = 9` (`herd-work.ts` 49–50) | source-verified |
| Powered fridge stays 4–6 C (no excursion); outage warms +4 C/night toward 20 C | `checkVaccineFridge`: `temp = powered ? 4 + round(noise*2) : min(20, current+4)` with noise uniform in [0,1] → 4,5,6 when powered (`herd-work.ts` 599–603) | source-verified |
| Excursion increments once temp ≥ 9 C | `excursion = temp >= VACCINE_FRIDGE_EXCURSION_C`; counter += excursion ? 1 : 0 (604–610) | source-verified |
| Efficacy = max(0, 1 - excursions*0.1); ten excursions collapse to zero | `vaccineEfficacy` (`vaccine-efficacy.ts` 6–9); re-exported from `herd-work.ts` per doc | source-verified |
| Counter read from `state.extendedSystems?.herdWork?.fridgeExcursions`, default 0 | `vaccine-efficacy.ts` 7; `herdWorkFor` synthetic default (`herd-work.ts` 107–118) | source-verified |
| First-use materialization: vaccination path creates the seam if absent | `if (state.extendedSystems?.herdWork === undefined) nextState = {...state, extendedSystems:{...,herdWork: herdWorkFor(state)}}` (`herd-health-programme.ts` 321–330); booking herd work also creates the seam via `withWork` (`scheduleHerdWorkDay` → `herdWorkFor`, 286) | source-verified |
| Powered farm with no seam is skipped by Night | `if (herdWork === undefined && powerAvailable(state)) return state` (`advanceHerdWorkNight` 625–627); comment explains synthetic-perfect rationale (622–624) | source-verified |
| Outage with no seam still creates/warms the fridge | same guard: only *powered + no seam* is skipped; outage reaches `checkVaccineFridge` which materializes via `herdWorkFor` (598) | source-verified |
| Excursions do not decay after power returns | no decrement exists in `checkVaccineFridge`/`advanceHerdWorkNight` (593–630); efficacy is a function of cumulative count | source-verified |
| Alerts: due sessions + excursion temperature, with enabling tool | `herdWorkAlerts` returns `manage_herd_work`-enabled alerts for due sessions and a `high` fridge-excursion alert when `temp ≥ 9` (`herd-work.ts` 633–675); fanned into observation at `observe-views.ts` 5073 | source-verified |
| `get_herd_status` exposes fridge temp/excursions from `herdWorkFor` | `foundation.ts` 315 and 410–413 | source-verified |
| Power authority | `powerAvailable(state)` imported from `power-system.ts` (`herd-work.ts` 24) | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_herd_work` (herd-work registry) for booking; `get_herd_status` (fridge readout); `get_observation` (excursion alert). No direct "set fridge" tool exists — the counter is Night-driven only.
- **Registration & availability predicate:** `herdWorkToolEntries` (`tools/registry/herd-work.ts`), `manage_herd_work` in `LIVESTOCK_ONLY_TOOLS` (`registry.ts` 1047). `get_herd_status` in foundation group.
- **Handler:** `manage_herd_work` → `scheduleHerdWorkDay` (`herd-work.ts` 274+); reads via `herdStatus`.
- **Engine mutation:** `advanceHerdWorkNight`/`checkVaccineFridge` mutate `extendedSystems.herdWork.fridgeTempC` and `fridgeExcursions`; `runHealthDiagnostic` reads `vaccineEfficacy` for the roll.
- **Scheduler/Night caller:** `runNightDomainPasses` (`labor-system.ts` 520–559, call at 547), itself called from `createLaborSystem.run` at night for both owner-only and hired-labour farms (628, 1174).
- **Persisted state & invariants:** `HerdWorkState.fridgeTempC/fridgeExcursions` (`herd-work.ts` 83); `invariants-extra.ts` 1081 checks `fridgeExcursions >= 0`; `vaccinations[].efficacy ∈ [0,1]` checked by `invariants-livestock.ts` 43–46.
- **Observation/alert:** `get_herd_status.fridge` (foundation 410–413); `herdWorkAlerts` → `observe-views.ts` 5073.
- **Ledger/NAV settlement:** none for the fridge itself (`checkVaccineFridge` returns `costCents: 0`, 612); vaccination cost is charged in `runHealthDiagnostic`.
- **Exact source symbols:** `advanceHerdWorkNight`, `checkVaccineFridge`, `herdWorkFor`, `vaccineEfficacy`, `herdWorkAlerts`, `runNightDomainPasses`, `createLaborSystem`, `powerAvailable`.
- **Evidence class:** source-verified; Night wiring re-derived from current source, not runtime-probed.

## Notes / gaps

- PHH-8 (Low, still open per prior notes): `herdWorkFor` returns a synthetic `{fridgeTempC:4, fridgeExcursions:0}` when no seam exists, and `advanceHerdWorkNight` deliberately skips a powered farm without a seam. A programme-only farm that never books `manage_herd_work` and never suffers an outage therefore reports a permanently perfect cold chain, and every vaccination roll passes (`efficacy = 1 > any roll ∈ [0,1)`). Fix: materialize a real fridge seam on first `schedule_health_programme`/`run_herd_diagnostic kind=vaccinate` by persisting `herdWorkFor(state)` into `extendedSystems.herdWork` (rather than only into the local `nextState` of `runHealthDiagnostic`), or have `advanceHerdWorkNight` always persist a meter for powered farms too.
- Source-verified nuance: an outage *does* create and warm the fridge even with no prior seam, so a farm that experiences a power failure will accrue excursions normally. The synthetic-perfect case is limited to farms that never have an outage and never book herd work.
