# 04 — Cap computation

Stage: trace `phaseAncillaryCapCents`; is the phase cap applied to every call and does it reflect the documented phase rules?

## Contract

`lat.md/enterprise-economics.md#Ancillary income` publishes a per-phase cap through `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` and a season ceiling through `SEASON_ANCILLARY_CAP_CENTS`. The cap is described as cumulative within a phase and shared by the ancillary routes.

## What works

- `PHASE_CAP_CENTS` is `morning: 6000`, `afternoon: 9000`, `evening: 4500`, `night: 3000` (`source-verified`: `ancillary-income.ts`).
- Live callers of `phaseAncillaryCapCents`: `record_ancillary_income` (`registry/finance.ts:3183`), `accept_custom_job` (`custom-job-market.ts:695`), `hostAgritourism` (`diversified-enterprises.ts:705`), and the invariant hub (`state/invariants-extra.ts:3130`). Every ancillary settlement path consults it.
- All three settlement paths share `state.extendedSystems.ancillary` (`{incomeCents, capYearIndex, capDay, capPhase, recordedThisPhaseCents}`), so phase headroom is cumulative across `record_ancillary_income`, `accept_custom_job` and `host_agritourism`.
- `record_ancillary_income` is phase-gated to `M/A/E` and maps a defensive `night` phase to `evening`; `night` cannot reach the handler (`runtime-probed`: after evening `end_phase`, the afternoon-style call returned `PHASE_NOT_ALLOWED`, declared phase `M/A/E`).
- Probed phase caps on seed 1: morning recorded `6000` of 16,000 gross; afternoon recorded `9000`; evening recorded `4500` (`runtime-probed`).
- Season boundary: truncation to the last `1000` cents, then zero (`runtime-probed`).
- Invariants reject an out-of-cap persisted seam (`source-verified`: `invariants-extra.ts#assertAncillaryAndLabourSeams`).

## What is broken or missing

1. **`remainingPhaseCapCents` in the result is pre-call.** In `record_ancillary_income`, `remainingCap = phaseAncillaryCapCents(phase) - alreadyRecorded` is computed before applying the call, and the response returns `remainingPhaseCapCents: remainingCap` unchanged. The season sibling is post-call (`seasonAncillaryRemainingCents(seasonAfter)`). Probe call 1 returned `recordedCents: 6000` and `remainingPhaseCapCents: 6000` when the true remaining was 0 (`runtime-probed`). An agent that trusts the phase readout will believe it still has headroom and repeat capped calls.
2. **No pre-call phase-cap readout.** The phase cap and remaining phase headroom are not in `buildObservation` or any read tool; they only appear in the response to the call that consumed them (see 01).
3. **`PHASE_CAP_CENTS` is module-private.** There is no exported constant for the phase cap table, only the function; a client wanting to render all four caps must call `phaseAncillaryCapCents` for each phase (minor API completeness).

## Fix

- In `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income`), report `remainingPhaseCapCents: Math.max(0, remainingCap - recordedCents)` (post-call), matching the post-call `remainingSeasonCapCents`. Keep a separate `phaseCapBeforeCents` only if needed for diagnostics.
- Expose the phase cap and headroom in the observation's ancillary block (see 01) so the agent can plan before calling.
- Export the phase cap table or a `phaseAncillaryCapSummary()` helper if a UI/observation needs all four values.

## Evidence

- `source-verified`: `ancillary-income.ts#phaseAncillaryCapCents`; callers in `registry/finance.ts`, `custom-job-market.ts`, `diversified-enterprises.ts`, `state/invariants-extra.ts`.
- `runtime-probed`: morning `recordedCents 6000`, `phaseCapCents 6000`, `remainingPhaseCapCents 6000`; afternoon `recordedCents 9000`, cap 9000; evening `recordedCents 4500`, cap 4500.
- `runtime-probed`: season boundary 3,999,000 → recorded 1000 → 0.
