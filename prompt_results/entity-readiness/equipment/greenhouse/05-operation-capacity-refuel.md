# 5. Operation and capacity

## Evidence matrix

| Mechanic | Source symbol | Evidence | Result |
|---|---|---|---|
| One night pass per climate field | `runNightDomainPasses` (`labor-system.ts:551`) → `advanceGreenhouseNight` (`:576`) | loops `next.fields` once, patches in place | pass |
| Growth not duplicated | crop growth is `agronomy.ts` (once per tick); the greenhouse pass only mutates the climate record | pass |
| Energy debited through the ledger | `chargeGreenhouseEnergy` (`greenhouse-climate.ts:319`) → `postLedgerEntry` utilities/cash | pass |
| Water use | none added by the seam; field irrigation is the shared `irrigate_field` / `waterSystemStatus` path | pass (no dedicated greenhouse water draw) |
| Scouting idempotency | `sinceScout < 3` → `PREREQUISITE` (`:650`) | pass |
| Beneficial idempotency | `beneficialReleasedToday` → `PRECONDITION_FAILED` `DUPLICATE_RELEASE` | pass |
| Scouting / beneficials bind labour | neither takes hours or a work order; `scoutGreenhouse` debit is a flat 1,000 c to `utilities` | **gap F-06** |
| Beneficial cost scale | `releaseBeneficials` charges `field.acres × costCentsPerAcre` (`beneficials.ts:171`) → 40× on the opening field for a 1-acre cover | **gap F-06** |
| Transplant capacity | `raiseTransplants` caps cells at `MAX_TRANSPLANT_CELLS = 20_000`, batches at 12; no link to `protectedCoverAcres` | **gap F-07** |
| Rejected action rolls back | every failure branch returns the original `state` (`greenhouse.ts` cases) | pass |

## Source-derived capacity arithmetic

- Opening field `F-001` is 40 ac (`scenario.ts:704`), so a 1-acre greenhouse
  covers 2.5 % (yield lift 1.00875, frost buffer 0.1 °C, season extension
  round(2.25) = 2 days).
- `seed-populations.ts` gives 3,500 seeds/ac for pumpkin and dry bean → a
  40-acre stand needs 140,000 plants; a full 20,000-cell batch reaches ~14 %.

## Result

**Partially functional** (source-verified).
