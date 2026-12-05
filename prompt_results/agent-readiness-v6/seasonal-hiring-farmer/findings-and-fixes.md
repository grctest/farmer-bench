# 87 Findings and fixes (ranked)

Proposals only; nothing modified. Regressions proposed, not run. H-03 (ramp readout) is resolved — confirmed, not re-reported below.

## H-01 — High — Night emergency caller exists but discards settlement (evolved)
- **Evidence:** `labor-system.ts:762-813` uses only `bondAfterCents`+notice; losses/cost dropped; `night_calving` never triggered; requires pre-set reserve. Public tool does settle (`labor.ts:1641-1790+`).
- **Exact fix:** extract shared `settleNightEmergency(state, kind, clock)` used by both tool and `resolvePersistedNightEmergencies`; Night caller applies ledger posting, stock/milk/repair losses, and triggers `night_calving` from due-calving state; when no reserve set, still apply uncovered losses + notice (or explicitly document reserve-set as prerequisite in `get_observation` alerts).
- **+ regression:** burst pipe at Night with funded bond ⇒ bond and cash both fall by overtime cost, pipe covered.
- **− regression:** uncovered cooler failure at Night ⇒ dumped-milk loss posted once; replay same night ⇒ no double loss (notice-id dedup).

## H-02 — High — Declared reliability/no-show/skill defeat seeded candidate (still open)
- **Evidence:** `labor.ts:401-430` (skill), `517-552` (reliability/noShowProb up to full override). Prompt note confirmed.
- **Exact fix:** when `index` supplied, ignore declared skill/reliability/noShowProb (echo in `ignoredArgs`) and bind `hireMarketCandidate` values (derive noShowProb = 1−reliability); without index, cap declared reliability at pool max/min band and derive noShowProb from reliability (reject independent override or clamp to ±0.05 of derived).
- **+ regression:** index hire with `reliabilityScore:0.98` ⇒ hired seam reliability = candidate's, declared echoed ignored.
- **− regression:** reliability 0.99 still `VALIDATION_ERROR` (range preserved).

## H-04 — High — Caller `seasonPhase` overrides clock phase for pool/surge (labelled ignored)
- **Evidence:** `labor.ts:359-396,646-650`; same pattern in `get_hire_market` preview (923-953).
- **Exact fix:** derive phase solely from `onboardingPhaseForDay(clock.day)` in both handlers; echo caller phase in `ignoredArgs` *without* using it (or reject mismatched phase with specific code).
- **+ regression:** harvest-day hire with `seasonPhase:'offpeak'` ⇒ peak pool/surge applied, ignoredArgs echoes.
- **− regression:** unknown phase string on read ⇒ clock phase used + echo (no 32-char-only bypass).

## H-05 — Medium — Pool slots reusable forever; index clamped silently
- **Evidence:** no hired-slot tracking in `labor.ts:380-396`; clamp `Math.max(0,Math.min(pool-1,idx))`.
- **Exact fix:** persist hired market slots `(seed,week,phase,index)` in labour-management state; re-hiring same slot ⇒ `CANDIDATE_UNAVAILABLE` with enabling hint; out-of-range index ⇒ `VALIDATION_ERROR` with poolSize.
- **+ regression:** hire index 2 twice same week ⇒ second refused. **−:** next week same index ⇒ available again.

## H-06 — Medium — Payroll assessed-penalty carryover undercharges repeat late episodes
- **Evidence:** preserved on full pay (`labor-payroll.ts:156-161`; `labor-system.ts:1400-1405`); incremental formula (`payroll-night.ts:101-108`).
- **Exact fix:** reset `payrollPenaltyAssessedCents` to 0 when payable reaches 0 (both tool and Night snapshot).
- **+ regression:** pay late bill fully, accrue again, go late ⇒ penalty increments from 0. **−:** partial pay ⇒ assessed preserved, no double-post next Night.

## H-07 — Low — Ramp total phase-dependent; retention has no direct tenure term
- **Evidence:** `labour-ramp.ts:54-77` (current-phase total); quit roll inputs (`labor-system.ts:1163-1169`).
- **Exact fix:** freeze ramp total at hire (`worker.onboardingTotalDays`) or document phase-recompute in hire response; optionally add small tenure term to morale. Document-only acceptable.
- **+ regression:** remaining days never increase across a read pair. **−:** skill≥0.8 ⇒ 0 always.

## H-08 — Low — Reserve bond not cash-escrowed
- **Evidence:** `labor.ts:1550-1567` checks bond≤cash at set time, no ledger/escrow; bond can exceed later cash.
- **Exact fix:** post bond as restricted-cash transfer at set, or re-validate bond≤cash at draw and cap covered cost accordingly (public tool path already posts wage from cash).
- **+ regression:** bond set, cash spent elsewhere, Night draw ⇒ covered only up to available cash. **−:** bond 0 ⇒ uncovered path unchanged.

## H-09 — Low — §1 lat maps missing (shared 85 T-11 / 86 V-10)
- As in 85 T-11.
