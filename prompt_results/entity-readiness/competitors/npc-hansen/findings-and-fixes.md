# Findings and fixes

Re-derived on 2026-12-28 from current source for
`prompts/plan-prompt/competitor-01-npc-hansen.md`. Evidence class
`source-verified` only — runtime behaviour was not re-probed.

## Open findings

### NH-H1 — High — `get_shared_market` publishes contradictory contractor capacity

`src/farmbench/tools/registry/foundation.ts#sharedMarketReport` builds the
same service/week capacity twice:

- `contractor.weeks[]` (lines ~1004) passes `npcBookedSharePct` into
  `contractorAdjustedRemainingPct`;
- the top-level `contractorCapacity[]` (lines ~1041) omits it.

With the shipped arena (`npcContractorCapacityPct = 120`, farm base `100`,
`npcContractorSharePct = 54.55%`) the top-level array overstates the arena-
adjusted remaining capacity by roughly 2.2× for the same service/week in the
same tool response. The booking gate, `get_contractor_market` and
`get_competitors` all apply the NPC share, so the summary row contradicts the
rest of the competitor surface (the documented contract is one split for
every contractor surface: `src/farmbench/engine/competitor-arena.ts#npcContractorSharePct`).

**Fix:** in
`src/farmbench/tools/registry/foundation.ts#sharedMarketReport`, pass
`contractorContext(state, service, contractorWeekIndex)` (or at minimum
`npcBookedSharePct`) into `contractorAdjustedRemainingPct` for the top-level
`contractorCapacity` loop, or delete the duplicate array and point callers at
`contractor.weeks`.

**Regression scenarios:**

- Positive (with arena): `data.contractorCapacity[service].remainingCapacityPct`
  equals `data.contractor.weeks[0].remainingCapacityPct` and the value published
  by `get_competitors.contractorCapacity` and `get_contractor_market` for the
  same week.
- Negative (no arena): both surfaces fall back to the seeded regional market
  and agree with `get_contractor_market`; the summary still reports
  `contractorSource: 'seeded_regional_market'`.

### NH-M1 — Medium — NAV adjustment is not the single NAV authority

`src/farmbench/engine/competitor-arena.ts#npcCapacityNavAdjustmentForArena`
(and `npcCapacityNavAdjustmentCents`) is applied by `scoreFarmRun`, `navFor`,
`get_nav_breakdown` and `get_observation` (via `terminalNavCents`), but not by:

- `src/farmbench/engine/facade.ts#computeNavSnapshot` (dispatcher receipt
  `navCentsBefore`, provider prompt `navCents`, exploit checks);
- `src/farmbench/tools/registry/finance.ts` underwriting
  (`computeNav(state).total`);
- `src/farmbench/engine/finance/lending-night.ts` covenant / insolvency;
- `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (uses
  `forcedLiquidationBreakdown` directly);
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`.

For the shipped arena the same state reports NAV 16 bps apart depending on the
surface. Bounded, not a money mint, but violates one-authority NAV.

**Fix:** choose one authority. Either apply the adjustment inside
`src/farmbench/engine/scoring.ts#computeNav` (and drop the extra adds in
`navFor` / `withNpcCapacityAdjustmentForState` / `scoreFarmRun` to prevent
double counting), or route every NAV consumer through `navFor` /
`withNpcCapacityAdjustmentForState` (including `computeNavSnapshot`,
`terminalSettlementPayout`, and the credit/covenant readers).

**Regression scenarios:**

- Positive: for a state with an arena, `navSnapshot(run).navCents`,
  `get_nav_breakdown.totalCents`, `get_observation.finance.navCents` and
  `scoreFarmRun(...).terminal.total` all agree.
- Negative: for a state without `state.competitors`, all NAV numbers are
  bit-identical to the pre-adjustment baseline (adjustment 0, no bucket).

### NH-L1 — Low — dead "elevator slot is fully booked" alert

`src/farmbench/engine/observe-alerts.ts` emits an alert when
`slot.bookedUnits >= slot.capacityUnits`. `elevatorSlots` builds
`bookedUnits = competitorElevatorQueueUnits(...) = min(capacity −
farmReserveUnits, ownerBookedUnits)`, which is always strictly below
`capacityUnits` for any normal roster. With the shipped catalog
`bookedUnits = 4000 < capacityUnits = 5000`, so the alert can never fire, even
when the farm fills the remaining 1,000 bu.

**Fix:** test the whole window, e.g.
`slot.bookedUnits + (slot.farmBookedUnits ?? 0) >= slot.capacityUnits` (or
`capacityUnits − bookedUnits − (farmBookedUnits ?? 0) <= 0`).

**Regression scenarios:**

- Positive: schedule a delivery that consumes the remaining
  `capacity − npcBooked` units for a day and the observation includes the
  `elevator:queue:SLOT-…` alert naming `get_elevator_slots`.
- Negative: an empty farm booking on the same day produces no alert.

### NH-L2 — Low — queue exhaustion recovery is split across three tools

`get_competitors` is read-only and never refuses a full queue; the refusal
(`SLOT_FULL`, with `npcBookedBu`, `booked`, `capacityBu`, `nextAvailableDay`)
lives on `schedule_delivery`, and `haul_load` returns `SLOT_REQUIRED` first.
That is not a functional failure (the gate is specific and non-destructive),
but a caller cannot ask `get_competitors` for the next free day.

**Fix (optional):** add a `nextAvailableDeliveryDay` / `elevatorRoomByDay`
field (or an `enablingTool: 'schedule_delivery'` hint) to
`src/farmbench/tools/registry/advanced-systems.ts#competitorsTool`, computed
from `remainingReceivingBu` for the shared elevator keys.

**Regression scenarios:**

- Positive: with a full shared-elevator day, `get_competitors` still returns
  `OK` and publishes the room-per-day / next-free-day summary.
- Negative: with no arena, the field is `null` and no refusal is implied.

## Dismissed prior findings

- **Previously reported "unexported `get_competitors` / `elevatorSlots`" (older
  Medium findings): not a finding.** `get_competitors` is a tool name in the
  registry, not an exported function, and `elevatorSlots` is an intentional
  module-private helper. Both are used internally and exposed through the
  registry / arena state.
- **Historical IDs NH-01…NH-05:** the post-remediation notes state NH-01/03/02
  were resolved (the farm-NAV lever, unwired runner helpers and
  single-owner/zero-occupancy issues). This pass re-derived the current source
  independently: the lever is applied in `scoreFarmRun`; `get_competitors`
  publishes `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking`;
  and `elevatorSlots` sums all four catalog rows. Those are confirmed resolved
  (source-verified). NH-04's "advance helper is a validity wrapper" is not
  present in the current tree (the engine helper `advanceCompetitorArenaState`
  performs the real advancement); the NH-05 naming caveat is restated above as
  NH-L2.

## Existing regression coverage (committed artifacts, not executed here)

- `tests/unit/engine/enh-competitor-arena-authority.test.ts` covers
  deterministic opening economics, idempotent advancement, copied public rows,
  summary derivation, runner/engine NAV parity, symmetric downside and the
  annual NAV band.
- `tests/unit/entity-readiness/competitors-elevator-queue.test.ts` covers the
  farm-reserved pooled queue, destination scoping, the slot mirror, and the
  calendar-fact occupancy.

No test currently asserts the two capacities inside `get_shared_market` agree
(NH-H1) or that the full-slot alert fires (NH-L1).

## Implementation status

All four open findings were implemented and verified by
`tests/unit/entity-readiness/npc-hansen-readiness.test.ts` (4 pass, 0 fail), plus
the existing competitor/NAV suites listed in `verification.md`.

| Finding | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| NH-H1 | High | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` — top-level `contractorCapacity` loop now passes `npcBookedSharePct`, matching `contractor.weeks`. | `npc-hansen-readiness.test.ts` "NH-H1": `get_shared_market` row equals its own `contractor.weeks[0]`, `get_competitors.contractorCapacity` and `get_contractor_market`; no-arena fallback reports `seeded_regional_market`. |
| NH-M1 | Medium | Implemented and verified | `src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding`, `#forcedWindowDeadline`; `src/farmbench/tools/registry/finance.ts` (two underwriting reads); `src/farmbench/tools/registry/finance-credit.ts`; `src/farmbench/engine/finance/lending-night.ts` (covenant and insolvency); `src/farmbench/runner/lifecycle-drivers-environmental.ts` (environmental/paired/cold-start counterfactuals); `src/farmbench/season/human-baseline.ts#computeTerminalNav`; `src/farmbench/runner/replay-cursor.ts#diffFrames`; `src/_elysia/app/src/sessions/observation.ts`. All now call `withNpcCapacityAdjustmentForState` / `canonicalNavBreakdown`; `navSnapshot` and `terminalNavAssessment` already owned the adjustment. No opening-state score was changed (`scoreFarmRun` still charges the opening adjustment at 0 by design). | `npc-hansen-readiness.test.ts` "NH-M1": `navSnapshot`, `get_nav_breakdown.totalCents`, `get_observation.finance.navCents`, `scoreFarmRun(state,state).terminal.total` and `terminalNavAssessment(...).liquidation.total` all agree on the shipped arena; with `state.competitors` removed the adjustment is 0, there is no bucket, and every total equals the raw fold. |
| NH-L1 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` full-slot alert tests `slot.bookedUnits + (slot.farmBookedUnits ?? 0) >= slot.capacityUnits` and reports the combined occupancy. | `npc-hansen-readiness.test.ts` "NH-L1": filling the remaining window via `schedule_delivery` raises `elevator:queue:SLOT-…` naming `get_elevator_slots`; the same day with no farm booking emits no alert. |
| NH-L2 | Low | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (get_competitors) now publishes `elevatorRoomByDay` (id, day, capacity, NPC/farm booking, available units) and `nextAvailableDeliveryDay`. | `npc-hansen-readiness.test.ts` "NH-L2": `get_competitors` returns `OK` with per-day room and the first free day; without an arena it returns `[]` and `null`; `{}` remains valid through `validateToolArgs`. |

Intentional behavior change: NAV readers that previously used the raw
`computeNav` total now include the same bounded arena occupancy adjustment as
scoring and observations. Finance underwriting, covenants and insoluble-state
accounting therefore see the same NAV the score reports; SCORING_POLICY_VERSION
is unchanged because the adjustment itself was already part of v5 scoring.
