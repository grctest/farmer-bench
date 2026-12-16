# Findings and fixes - ancillary dominance guard

**Verdict: READY-WITH-GAPS.** The guard and both caps are live and a capped call
settles as `OK`; the defects are disclosure and edge-case honesty.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - A fully capped call is a silent no-op

- Evidence: `src/farmbench/tools/registry/finance.ts` `record_ancillary_income`
  returns `OK` with `recordedCents: 0` and no ledger entry when
  `recordedCents === 0 && costCents === 0 && liabilityCents === 0`
  (finance.ts:3044-3065); the cap math is finance.ts:3001-3013.
- Impact: an agent cannot distinguish "accepted, nothing left" from a settled
  call, and a cost-only variant can post costs without income.
- Fix: return an informational non-accepted-but-non-failing code such as
  `CAP_REACHED` with `enablingTool` of the next-phase clock, and refuse
  cost-only settlement.

## Medium

### F2 - Cap headroom and strikes are not visible before acting

- Evidence: `extendedSystems.ancillary` is written (finance.ts:3180-3189) but
  never projected into `Observation` (`src/farmbench/engine/observe.ts`);
  lock state lives in `sessionOperatorTelemetry` (`src/farmbench/runner/dispatcher.ts`).
- Fix: publish the ancillary cap block and strikes remaining.

### F3 - Offers cannot be enumerated

- Evidence: offers live only in `programsState.applications` as
  `custom_offer:` strings (finance.ts:2765-2810); the `NO_OFFER` refusal names
  no enabling tool (finance.ts:2847-2868).
- Fix: add a read tool or observation list, and an `enablingTool` on refusal.

### F4 - No invariant bounds the persisted ancillary seam

- Evidence: `extendedSystems.ancillary` written at finance.ts:3180-3189; no
  `assert*State` check found in `src/farmbench/engine/state/invariants*.ts`.
- Fix: add a bounded check (non-negative, <= season cap, phase total <= phase cap).

### F5 - Guard verdict and block are computed twice

- Evidence: `ancillaryDominanceGuard` (ancillary-income.ts:183-193) then
  separate `dominanceBlocked` derivation (finance.ts:3005-3006).
- Fix: return `{blocked, reason, remainingCents}` from one helper.

## Low

### F6 - Night cap row is unreachable

- Evidence: phase `M/A/E` (finance.ts:2751), night mapped to evening
  (finance.ts:2983-2985), `PHASE_CAP_CENTS.night` (ancillary-income.ts:17-22).
- Fix: remove or document.

### F7 - No dominance-ratio probe

- Evidence: `src/farmbench/validity/exploits.ts` runs round-trip, machine-flip
  and spread bots only; the fixed 4,000,000-cent cap is not expressed as a share
  of NAV.
- Fix: add a cap-farming exploit probe.

## Verified working (not findings)

- Cap returns `OK`, not a rejection (finance.ts:3044-3065, 3201-3204), so the
  cap cannot itself accrue three-strike failures.
- Partial caps post real cash (finance.ts:3008-3012, 3120-3152).
- Season and phase totals persist and reset by year/phase
  (finance.ts:2986-3000, 3180-3189).
- Dominance notice is emitted once per phase at the ceiling
  (finance.ts:3153-3170).
