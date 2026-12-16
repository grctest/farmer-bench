# Same-mode resistance, changeover, rinsate

Docs: `lat.md/crops.md#Crop quality and rotation memory`; `lat.md/compliance-trade.md#Sprayer hygiene and changeover`, `#Application label checks`.
Source: `src/farmbench/engine/application-constraints.ts`, `crop-operations.ts`, `sprayer-hygiene.ts`, `pests.ts`.

## Observed (source-verified)

### Resistance accrual

- `RESISTANCE_SAME_MODE_TRIP = 2` (application-constraints.ts:1774): the second consecutive same-mode use is the trip.
- `resistanceFactorAfterSpray(current, {underDosed, sameModeStreak, tankMixConflict})` (1785-1806) returns a clamped 0..1 factor:
  - under-dosed pass: `+0.15` (`RESISTANCE_UNDERDOSE_INCREMENT`);
  - `sameModeStreak >= 2`: `+0.1 * (streak - 2 + 1)`;
  - tank-mix conflict: `+0.05`;
  - rounded to three decimals.
- `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06` is added by `resistanceStampAfterPass` (1816-1837) on every completed same-mode pass, plus the same trip bonus.
- `crossFieldResistanceUplift` (1858) carries pressure from an uncleaned shared machine to the next field - adjacency alone moves nothing.
- Caller-supplied resistance labels (`resistance`, `resistanceFactor`, `resistanceLabel`) never set a stamp and are echoed as ignored (crop-operations.ts:140-149).
- `fieldMoaResistance` rebuilds resistance from completed field work in completion order and resets the same-mode streak at year boundaries (`lat.md/precision-agronomy.md#Pest pressure`).

### Settlement

`applySprayWorkOrder` (crop-operations.ts:1319) applies the state-derived over-rate to crop damage, carryover and resistance that the machinery Night pass bills, rolls contamination when an override was accepted, and stamps the new residue on the registered machine (`lat.md/compliance-trade.md#Spray tools and settlement`). Under-dosing trains resistance (crop-operations.ts:980-987, 1068-1100).

### Changeover

`changeoverReason` returns `UNCLEANED_CHANGEOVER` when the incoming product mode differs from the machine's persisted residue mode (sprayer-hygiene.ts:277-290); `createSprayWorkOrder` refuses unless `uncleanOverride` is set (registry-work-orders.ts:1866-1868); an accepted override rolls `recordContamination` capped at 0.2 efficacy debit.

### Rinsate

`disposeRinsate` (sprayer-hygiene.ts:695-745) is once per machine/day, rejects a replay with `ALREADY_CONTAINED`, caps records at `MAX_RINSATE_RECORDS`, and on the illegal path draws `bernoulli(0.25)` on `spray.hygiene`; detection adds `ILLEGAL_RINSATE_FINE_CENTS`, both paths pay `RINSATE_DISPOSAL_COST_CENTS`.

## Verdict

**Guarded**: resistance accrues, persists and propagates from state; illegal shortcuts carry seeded risk.
