# Findings and fixes

All findings are **source-verified** against current
`/workspace/farmer-bench/src/farmbench` (2026-12-13). No runtime probe was
authorized. Prior H-01/H-02/H-03 are re-derived at current symbols.

## SH-01 (High) - caller-declared season phase prices hiring

- **Evidence.** `seasonPhase = requestedSeasonPhase || onboardingPhaseForDay(clock.day)`
  (`tools/registry/labor.ts:362-365`) drives `hireMarketPoolSize`,
  `hireMarketCandidate`, `hireSurgeMultiplier` and `hiringCostCents`
  (`labor.ts:378-400, 600-608`); the declared phase is echoed in
  `ignoredArgs` when it differs (`labor.ts:673-677`).
- **Impact.** Hiring during planting/harvest with `seasonPhase: 'off'` pays
  1x instead of 1.35-1.4x and draws the easier off-peak pool; the echo claims
  the value was ignored.
- **Fix.** In `hire_worker`, always derive from the clock (or refuse a
  mismatch) and drop the false `ignoredArgs` entry.
- **Positive regression.** A planting-window hire with a bogus off-peak phase
  is priced at 1.35x and reports the clock phase.
- **Negative regression.** An off-peak hire keeps the 1x base and the 12-16
  pool.

## SH-02 (High) - no-show odds are caller-authored without a market ceiling

- **Evidence.** `marketNoShowFloor` is undefined without a candidate index,
  so `noShowProb` may be 0 while `reliabilityScore` is 0.6
  (`labor.ts:552-578`). Prior H-02 remains open.
- **Fix.** Floor `noShowProb` at `1 - reliabilityScore` in `hire_worker`.
- **Positive regression.** `{reliabilityScore: 0.6, noShowProb: 0}` persists
  `noShowProb: 0.4` and echoes the discarded 0.
- **Negative regression.** `noShowProb: 0.5` with reliability 0.6 is stored
  as 0.5.

## SH-03 (High) - Night emergency path settles no losses or overtime cash

- **Evidence.** `resolvePersistedNightEmergencies` updates only the bond and
  a notice (`engine/labor-system.ts:477-535, 570`); the tool posts cash and
  losses (`tools/registry/labor.ts:1663-1872`). Prior H-01 is partly closed:
  a Night caller exists, but its consequences are not settled.
- **Fix.** In the Night resolver, reuse the tool's settlement helpers for
  `stockLostHead`, `productLostUnits`, `repairBillCents` and the overtime
  `labor`/`cash` posting.
- **Positive regression.** An uncovered burst pipe at Night posts the repair
  bill and leaves the bond unchanged.
- **Negative regression.** A covered cooler failure debits overtime once and
  keeps product.

## SH-04 (High) - public resolver trusts wage/hours and has no once-key

- **Evidence.** `wageCentsPerHour` and `hoursNeeded` are caller inputs
  (`labor.ts:1621-1653`); the notice id is a fixed kind/year/day string with
  no prior check (`labor.ts:1693, 1732`).
- **Impact.** A one-hour, one-cent wage clears an emergency for 2 cents, and
  repeat calls append duplicate notices and repeat losses.
- **Fix.** Derive hours from `NIGHT_EMERGENCY_HOURS`, wage from the bound
  worker, and refuse if the kind/year/day notice already exists.
- **Positive regression.** A second call for the same kind/day returns
  `ALREADY_RESOLVED` without state change.
- **Negative regression.** A first call still resolves normally.

## SH-05 (Medium) - candidate index silently clamps

- **Evidence.** `Math.max(0, Math.min(poolSize-1, requestedIndex))`
  (`labor.ts:383-390`).
- **Fix.** Refuse an index outside `[0, poolSize-1]` with the pool size.
- **Positive regression.** Index 99 returns `VALIDATION_ERROR` and no worker.
- **Negative regression.** Index 0 hires the first candidate.

## SH-06 (Medium) - free worker housing improves morale

- **Evidence.** `housing: 'provided'` avoids the -10 morale pressure
  (`labor-system.ts:803-806`) and costs nothing in
  `set_worker_schedule` (`labor.ts:1000-1035`).
- **Fix.** Price housing (per-hand cost or structure capacity) before it
  affects morale.
- **Positive regression.** Declaring housing without capacity/cash is refused.
- **Negative regression.** A paid housing record still lifts morale.

## SH-07 (Low) - omitted timeOffDays clears leave

- **Evidence.** `numberArg(input,'timeOffDays',0)` then written unconditionally
  (`labor.ts:966, 1025`).
- **Fix.** Preserve the existing value when the argument is absent.
- **Positive regression.** Setting housing only keeps 5 approved days.
- **Negative regression.** Explicit `timeOffDays: 0` still clears leave.

## SH-08 (Low) - quit odds are floored at 5% below morale 15

- **Evidence.** `max(QUIT_PROBABILITY, resignationRisk(...))`
  (`labor-system.ts:96-98, 903-910`).
- **Fix (or document).** If the floor is intended, state it in the morale
  readout; otherwise scale the quit chance continuously.

## SH-09 (Medium) - reserve bond is not escrowed

- **Evidence.** Cash is only checked at set time (`labor.ts:1569-1581`); the
  Night covered draw reduces the bond without a cash debit
  (`labor-system.ts:506-520`).
- **Fix.** Escrow the bond in the ledger or re-check cash at draw time.
- **Positive regression.** Spending the cash after setting the bond leaves the
  draw unpaid and the notice says so.
- **Negative regression.** A funded bond draws normally.

## SH-10 (Medium, economic) - timing levers are partly caller-authored

- **Evidence.** SH-01 and SH-02; no fixed-seed run was made.
- **Impact.** Profitability from hiring timing is not established.

## Re-audit guard status

- **H-03:** resolved (`rampDaysRemaining` published and consumed;
  `labour-ramp.ts`, `labor.ts:755-760`, `capacity.ts:371-375`).
- **H-01:** partly closed - a Night caller exists (`labor-system.ts:570`) but
  settles no losses/cash (SH-03).
- **H-02:** still open (SH-02).
