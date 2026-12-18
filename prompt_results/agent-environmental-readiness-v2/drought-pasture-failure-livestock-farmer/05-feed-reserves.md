# Stage 5 - Feed reserves

With pasture failed, survival is stored feed, stored water and mortality
settlement.

## What works (source-verified)

- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` lines 271-284
  projects days of cover, `#conditionDrift` lines 136-188 ties reserves to
  condition, and `#dailyMortality` lines 194-268 settles shortage mortality.
  `#reserveQualityReport` lines 295-377 is the agent-facing roll-up, and
  `#reserveAlerts` lines 792-860 feeds the observation.
- The live tick consumes feed and water per head, applies the drought water
  multiplier, and settles mortality through
  `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` lines
  387-494; `src/farmbench/engine/livestock.ts#updateLivestock` lines 230-284
  applies the losses to head, health and book value, and
  `#settleHerdBookValue` (lines 369-391) writes the value down once.
- Hay/silage can be bought, cut (`manage_pasture action=cut`, `field-work.ts`
  lines 1504-1688), stored and winter-topped-up from inventory
  (`livestock-tick.ts` lines 1341-1413).
- `insuranceSettlementNight` and forage disaster aid can offset losses; the
  aid ledger settles through `grantReceiptsNight`
  (`src/farmbench/engine/finance/transfers-night.ts` lines 259-326).

## Gaps for an agent

- **Cover days ignore drought demand** (Medium, carried M1). The reserve report
  is given the species' normal `dailyWaterL` with no 1.5x factor
  (`foundation.ts` lines 384-393), and `reserveAlerts` defaults to 30 L/head/day
  for every species with no drought input (`livestock-reserves.ts` lines
  801-829). During drought the printed `waterDaysRemaining` is 50% too high and
  the "water under one day" alert is late.
- **No herd-level days-to-mortality projection**: the reserve helpers that
  could publish it (`publishedReserveStatus`, `publishedGrazingDaysAvailable`,
  `reserveCoverageDaysForHerd`, `livestock-reserves.ts` lines 286-292,
  385-439) have no production callers (Low, new L5). The agent gets head counts
  and alerts, not a time-to-failure estimate.
- **Aid cannot bridge the same-week gap**: the 45-day receivable lag
  (`disaster-aid.ts` line 54, applied at line 542) means the claim posts a
  receivable but cash arrives later; an agent must hold feed/water reserves for
  the gap (design fact, documented in stage 6).
- **The aid evidence is self-declared** (Medium, new M8): the filing checks
  document-id strings, not actual feed inventory or loss.

## Fix

Publish drought-adjusted `waterDaysRemaining`, a days-to-mortality estimate and
the effective per-head need on `get_herd_status`; wire the unused reserve
helpers or remove them.

## Verdict

**Functional settlement, incomplete projection.** Mortality responds to
drought; the reserve dashboard does not.
