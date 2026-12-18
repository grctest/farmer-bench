# Stage 3 - Margin

Is `customWorkMarginCents`' margin basis posted to cash, or only displayed?

## What the design docs say

- `src/farmbench/engine/ancillary-income.ts` header: ancillary income is a time/liability trade-off, bounded by phase and season caps.
- `lat.md/enterprise-economics.md` (Ancillary income): `customWorkMarginCents` and `customWorkLateLiabilityCents` "price custom work and lateness"; the caller-gate detail says costs net through the ledger.
- `lat.md/finance.md` (Ledger): every money movement is a balanced posting; no subsystem can mint or lose cents.

## What the code does

- `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents` (128-139) is `revenue(rate, units) - cost(fuel, labor, wear, travel)`.
- In `record_ancillary_income` the helper is called as `customWorkMarginCents({ rateCents: 1, units: recordedCents, fuelCents, laborCents, wearCents, travelCents })` (`finance.ts:3047-3054`). The rate/units contract is bypassed with `1 x cappedCents`, so "margin" is just `recordedCents - costs`.
- The four cost inputs are caller-supplied and floored at zero (`finance.ts:3026-3042`). Nothing ties them to the bound harvest order's machine hours, fuel burn or wear - the scheduler already charges those for the order (`lat.md/scheduler.md`, `machinery-labor.md#Machinery wear`). A caller declaring zero costs receives the full capped income.
- The ledger (`finance.ts:3078-3150`) posts `custom_work` credit for the gross recorded cents, each declared cost to its expense account, and the late liability to `losses`; cash receives `margin - liability`. So the *margin basis itself* is not a posted line: gross income and itemized costs are, and the margin is only echoed in `data.netCents`.
- On the `accept_custom_job` path, `customWorkMarginCents` is not called at all (`custom-job-market.ts:401-420`), so no margin is reported even though the job settles.
- The off-farm wage leg is caller-priced too: `offFarmWageCents(offFarmHours, wageCentsPerHour)` (`finance.ts:2988`) uses the caller's wage. The calibrated authority `src/farmbench/engine/calibrated-livestock.ts#loadedWageCentsPerHour` (676-685) and the `average-farm-wage` calibration band (`src/farmbench/validity/calibration.ts:1193-1204`, 1,900-1,920 c/h) are not used by this path. The scripted driver pays 8,500 c/h (`src/farmbench/runner/scripted-day-loop.ts:18,485-488`) and lens 57 uses 10,000/1,000 c/h (`lifecycle-drivers-environmental.ts:1496-1512`), far outside that band.

## Verdict

Broken. The margin is a display value built from caller numbers, not an engine figure; only the aggregate cash effect is posted, and the same costs are already settled by the work-order scheduler.

## Findings

- F57-11 (medium): costs and wage are caller-supplied; calibrated wage authority unused.
- F57-15 (medium): `customWorkMarginCents` is called with rate 1 and units = cents.
- F57-04 (high): margin is not allowed to go negative on the accept path (`netCents = Math.max(0, ...)`).

## Fixes

1. Derive fuel/wear/labour from the bound harvest work order (`machinePhysicsForOrder`, persisted machine hours, payroll wage) and refuse a settlement whose declared costs contradict them.
2. Call `customWorkMarginCents` with the real offer `rateCents`/`units` and the capped revenue as a separate argument, or replace it with an explicit `netCustomWorkCents(cappedRevenue, costs, liability)`.
3. Price wage-only income at `loadedWageCentsPerHour()` instead of a caller wage.
4. Report `marginCents` on the `accept_custom_job` result as well, or stop claiming the market path prices margin.
