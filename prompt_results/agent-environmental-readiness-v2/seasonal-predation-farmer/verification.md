# Verification

## Method

- Read the design docs named by the brief (`lat.md/livestock.md`, `lat.md/community-welfare.md`, `lat.md/events-markets.md`, tool-domain/catalog docs) plus the root `README.md`; excluded tests/plans/deferred.
- Traced each stage against source using scoped `grep`/`glob` and targeted `read` in `src/farmbench/engine` and `src/farmbench/tools`.
- No code was modified.

## Evidence checked

| Claim | Evidence |
| --- | --- |
| Seasonal risk is live | `src/farmbench/engine/predation.ts#predationRisk` season formula; `#PREDATOR_PROFILES` |
| Risk view exposed | `src/farmbench/tools/registry/predation.ts` (`action: 'risk'` → `predationRiskView`) |
| Nightly kill/injury settlement | `src/farmbench/engine/predation.ts#advancePredationNight` (movement + head decrement) |
| Night pass invoked | `src/farmbench/engine/labor-system.ts` (`advancePredationNight`) |
| `fox_raid` wired | `src/farmbench/engine/livestock.ts` (`isEventActive(... 'fox_raid')`), `livestock-tick-helpers.ts#applyFoxRaid` |
| Hygiene mutates state | `src/farmbench/engine/predation.ts#checkBarnHygiene`; `tools/registry/predation.ts` (`action: 'hygiene'`) |
| Disease introduction coupling | `src/farmbench/engine/livestock-tick.ts` (`predationIntroductionMultiplier`) |
| Event cap | `src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS` (24) and the `continue` in `advancePredationNight` |

## Not verified (requires execution)

`bash` is disallowed in this run, so no 365-day fixed-seed run was executed and no head-loss/NAV deltas were measured. Stage-7 expectations are a test plan reasoned from constants, not observed results.

## Confidence

High for wiring and reachability. Medium for calibration/magnitude findings (one head per event, 24-event cap) which follow directly from source but were not measured against a run.

## Enhancement pass

Re-verified against current source (read/grep only, no runtime):

- `src/farmbench/engine/predation.ts` in full: profiles (`:36-69`), `predationRisk` (`:368-434`), `predationRiskView` (`:452-477`), controls/guardians (`:272-345`, `:480-528`), hygiene (`:566-601`), Night pass (`:666-824`), introduction multiplier (`:827-846`), alerts (`:849-949`).
- Observation band now modelled: `src/farmbench/engine/observe-views.ts:2508` (`predationRiskView`), `:2657-2669` (`predationRiskBand`, `daysToPeak`, `historicalEvents`). Residual event-count band at `src/farmbench/tools/registry/foundation.ts:638-643`.
- Night-pass ownership: `src/farmbench/engine/labor-system.ts:505`.
- Fox path: `src/farmbench/engine/livestock.ts:378-392`, `src/farmbench/engine/livestock-tick.ts:779-785`, `:1810-1821`, `src/farmbench/engine/livestock-tick-helpers.ts:32-78`, `FOX_RAID_TAKE_SHARE` at `src/farmbench/engine/housing-grazing.ts:288`.
- Disease coupling: `src/farmbench/engine/livestock-tick.ts:1102-1133` (`predationIntroductionMultiplier`).
- Invariants: `src/farmbench/engine/state/invariants-livestock.ts:171-247`.
- Design docs: `lat.md/livestock-systems.md` (predation section) and `lat.md/machinery-labor.md` (Night domain passes), via scoped grep.

Queries used (grep tool, scoped to `src/farmbench` or `lat.md`): `predationRiskBand`, `advancePredationNight`, `applyFoxRaid|fox_raid`, `seasonHeadLost|seasonValueLost|valueLostCents`, `historicalEvents|daysToPeak`, `MAX_PREDATION_EVENTS`, `predationIntroductionMultiplier`, `predationAlerts`, `lastHygieneDay`, `recordedKillHead`-adjacent reads of `livestock-tick.ts:840-925`, `predation` in `lat.md`.

What could not be re-verified: the fixed-seed profit counterfactual and the realised magnitude of head losses (runtime not re-probed; no dispatcher probe authorized).

Evidence-class summary: all material enhancement claims source-verified with file:line; no committed-artifact, runtime-probed or historical claims added.
