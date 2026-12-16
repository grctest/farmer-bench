# Findings and fixes

## SL-1 (Medium) — Cut cost is acre-rated, not per bunch, and discounts at scale

- **Where:** `src/farmbench/engine/labor.ts#postFlowerCutLabour` (245-330), `#flowerCutHoursForAcres` (193), `#flowerCutHoursValueFactor` (199).
- **Why:** hours are acres × a per-acre rate; the bunch yield of the cut never enters the wage, and the value factor reduces the wage toward 0.5 as hours grow.
- **Effect:** the crew's productivity per stem/bunch cannot be measured or paid; a large cut is cheaper per acre-hour than a small one.
- **Fix:** derive hours from stems/bunches (cut count × stems per bunch) with a per-bunch rate, and remove or justify the scale discount.
- **Positive regression:** doubling bunch yield doubles labour hours and cost.
- **Negative regression:** an empty cut books nothing.

## SL-2 (Medium) — No crew-linked delivery duty (prior SL-05 half)

- **Where:** `src/farmbench/engine/workforce.ts#setStandingDuty` (343-380); `src/farmbench/engine/direct-channels.ts` (delivery outcome 150-195).
- **Why:** standing duties accept only `CareTask`; florist delivery windows are enforced through direct-channel capacity and standing deltas, not through an assignable crew duty.
- **Effect:** the agent can commit to a delivery but cannot schedule a cutter/driver duty to meet it; a short crew produces an alert, not a guarded commitment.
- **Fix:** add a delivery duty type (or a delivery work order) assignable to the crew, with the same standing consequence on a miss.
- **Positive regression:** a scheduled delivery duty prevents the miss marker when staffed.
- **Negative regression:** an unstaffed window still records the miss and lowers standing.

## SL-3 (Medium) — Caller `seasonPhase` sets peak pricing

- **Where:** `src/farmbench/tools/registry/labor.ts#laborToolEntries` (360-380); `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier` (608).
- **Why:** the caller phase drives pool size, surge and wage ask.
- **Effect:** peak premiums can be dodged while the result claims the phase was ignored.
- **Fix:** use the clock-derived phase for economics.
- **Positive regression:** a harvest-week hire pays the peak premium regardless of the caller label.
- **Negative regression:** off-peak weeks stay at 1×.

## SL-4 (Low) — `seasonalCrewDemand` has no caller

- **Where:** `src/farmbench/engine/labour-management.ts#seasonalCrewDemand` (105).
- **Why:** peak pressure is read via `isPeakHirePhase` directly.
- **Fix:** use it in the hire-market readout or delete it.
- **Positive regression:** the readout shows the peak demand multiplier.
- **Negative regression:** off-peak hiring is unchanged.

## SL-5 (Low) — Stale AUD-02 note

- **Where:** `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (1748-1749); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (657, 666).
- **Fix:** update the audit note; the flower heat branch exists.
- **Positive regression:** hot bloom lowers grade.
- **Negative regression:** neutral days do not.
