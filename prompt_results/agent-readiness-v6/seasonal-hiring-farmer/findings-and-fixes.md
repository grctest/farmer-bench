# Findings and fixes

## SH-1 (High) — Caller-authored reliability/no-show without a market candidate (prior H-02)

- **Where:** `src/farmbench/tools/registry/labor.ts#laborToolEntries` (hire handler: reliability at 530-570, no-show at 550-568); `src/farmbench/engine/labour-management.ts#hireMarketCandidate` (711).
- **Why:** the market caps reliability and floors no-show only when `marketCandidate !== undefined`. Without an index, the caller's 0.6-0.98 reliability and 0-0.4 no-show are accepted independently.
- **Effect:** an agent can hire a perfect hand with no market draw, defeating peak-market scarcity and the reliability upcharge.
- **Fix:** when no index is supplied, derive the candidate from a seeded default slot (or clamp the caller values to that week's pool distribution).
- **Positive regression:** hiring without an index yields the seeded candidate's reliability/no-show, with caller values echoed as ignored.
- **Negative regression:** naming an index still binds that candidate's values.

## SH-2 (High) — Night emergency caller settles nothing beyond the bond

- **Where:** `src/farmbench/engine/labor-system.ts#resolvePersistedNightEmergencies` (464-522); compare `src/farmbench/tools/registry/labor.ts#laborToolEntries` (1650-1770).
- **Why:** the Night path calls `resolveNightEmergency` and writes `bondCents`/notice, but never posts the covered overtime to `labor`/cash and never applies uncovered stock, product or repair losses.
- **Effect:** covered emergencies reduce the bond without an expense; uncovered ones cost nothing. The advertised Night consequence is cosmetic while the public tool is real.
- **Fix:** reuse the public resolver's settlement (same helper) inside the Night path, posting once per notice id and applying losses through the existing stock/write-off helpers.
- **Positive regression:** a covered burst pipe posts overtime and lowers cash; an uncovered cooler failure dumps product.
- **Negative regression:** a second Night with the same notice id posts nothing.

## SH-3 (High) — Caller `seasonPhase` selects surge pricing and pool depth

- **Where:** `src/farmbench/tools/registry/labor.ts#laborToolEntries` (360-380); `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier` (608), `#hireMarketPoolSize` (613), `#hiringCostCents` (671).
- **Why:** `seasonPhase = requestedSeasonPhase || clockDerivedSeasonPhase`, and the requested value drives the pool, surge and wage ask. It is later listed in `ignoredHireArgs` when it differs from the clock phase, so the result says it was ignored after using it.
- **Effect:** in a harvest crunch an agent can pass an off-peak phase for the 1× price and the off-peak pool.
- **Fix:** use the clock-derived phase for economics and treat the caller value as display-only, or remove the argument.
- **Positive regression:** a harvest-week hire costs the surge price even if the caller passes `winter`.
- **Negative regression:** off-peak weeks still cost the base price.

## SH-4 (Medium) — Public resolver trusts caller wage/hours

- **Where:** `src/farmbench/tools/registry/labor.ts#laborToolEntries` (1608-1631).
- **Why:** `wageCentsPerHour` and `hoursNeeded` are caller arguments priced into the overtime cost; the Night path uses defaults.
- **Effect:** an agent can cheaply clear an emergency or overspend the bond, and the number is not state-derived.
- **Fix:** derive hours from the emergency kind and wage from the on-call worker's wage.
- **Positive regression:** the cost matches the roster's wage.
- **Negative regression:** an unknown kind still refuses.

## SH-5 (Medium) — Reserve bond is an earmark, not funded cash

- **Where:** `src/farmbench/engine/labour-management.ts#setLabourReserve` (198), `#resolveNightEmergency` (267).
- **Why:** `set_labour_reserve` checks cash but does not move it; the Night draw lowers the bond without a cash posting.
- **Effect:** the bond can exceed the cash actually left after other spending, and the overtime never hits cash at Night.
- **Fix:** post bond funding to a reserved account and settle draws from it.
- **Positive regression:** bond funding reduces spendable cash; a draw transfers from the bond.
- **Negative regression:** an unfunded reserve refuses.

## SH-6 (Low) — Payroll cash mirror

- **Where:** `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` (203-206).
- **Fix:** set `cashCents` from `accountBalanceCents(ledger, 'cash')`.
- **Positive regression:** cash equals the ledger balance after payment.
- **Negative regression:** a refused payment changes nothing.
