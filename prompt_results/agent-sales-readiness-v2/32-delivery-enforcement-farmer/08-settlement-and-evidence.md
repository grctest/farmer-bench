# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Verdict: NOT COSMETIC - BUT NOT EXERCISED BY THE DEFAULT SEASON.** Every delivered cent lands in cash, and missed windows land in cash and buyer standing. In a plain `--seed 1` run, however, `sell_spot` never takes the delivery path, so a full season would show direct-sale economics despite the run-level mandate.

## What works

- **runtime-probed** Cash lands at the delivered ticket, not at the offer: freight 777c at haul, then 4,690c at elevator settlement; a missed window posts 800c and docks standing 70 -> 63. These are ledger effects, not notices.
- **source-verified** Settlement is once-only and reconciled: state-derived ticket ids (`src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`), `ALREADY_SETTLED` on retry (`src/farmbench/tools/registry/logistics.ts:1433-1465`), and fail-closed `SETTLEMENT_RECONCILIATION_FAILED` (`:2001-2026`).
- **source-verified** The 365-day horizon is real: 365 days x 4 phases = 1,460 ticks (`src/farmbench/core/calendar.ts`, `lat.md/simulation.md:47`), and the delivery machinery runs every night of it through `createMarketSystem` (`market-system.ts:549-553`).
- **runtime-probed** A delivered sale can complete inside one day (booking in the morning, haul in the morning, settlement in the evening), so the loop is feasible within a season; the probe did exactly that.
- **source-verified** Buyer standing has a downstream price effect: blended standing multiplies the sale price (`buyer-standing.ts:153-214`; `markets-tool-sell-spot.ts:457-476`).

## What is missing for an evidence claim

- **source-verified / no probe** A full 365-day season was not executed. The operator forbids test-suite compute, and a full-year provider/agent season is not a lightweight targeted probe. The evidence here is day-1 fixed-seed dispatcher calls plus traced live callers.
- **source-verified** In the default run the mechanic is bypassed at `sell_spot` (stage 6), so a season's delivery standing would come only from voluntary bookings/hauls or a post-haul flip of `hasDeliveryInfrastructure` - not from the run-level mandate.
- **source-verified** The committed persona lens for this prompt does not exercise the delivery seam: `marketLens('32-delivery-enforcement-farmer', 'market.corn price', 515, 300, ['delivered','defaulted'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1330-1333`) only varies the corn market price between arms on a stocked lot; it stages no booking, haul, elevator or enforcement state, so both arms run the same default direct sale. No artifact currently measures the seam's season-level delta.
- **source-verified** Receivables do not participate: spot/elevator sales are cash (`src/farmbench/engine/markets.ts:942`).

## Season-level expectation (traced, not run)

In a 365-day season where the agent harvests and sells grain, the delivered path costs freight + handling + queue + possible miss penalties and can earn buyer premiums/standing, while the direct path pays friction only. The seam is economically real; whether enforcement is on is decided by a private flag, not by the run.

## Fix

Add a paired `delivery_enforced` vs `direct_settle` lens to the lifecycle drivers so the season-level cash/standing delta is committed evidence, and fix the split authority so the default run actually exercises the enforced path.
