# 08 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show one effect and one wear charge
per night in settled state?

**Result:** **Partial for the full-year window, works for the sampled window.**
A 30-day seed-1 walk (120 ticks, 30 Nights) records one applied effect and
exactly one wear point per Night; a day-365 → year-1 boundary probe records one
effect and one wear on each boundary Night and one annual-maintenance charge
per year with an idempotent replay. A live 365-day dispatcher year was not
completed in this environment (the engine takes ~2.2 s per phase, so 1,460
phases is ~54 min) and the scripted reference artifact contains no
automation-asset condition or wear data.

## Fixed-seed evidence

### 30-day walk (`probes/probe-07-multiday.seed1.ts` + `.out`)

`createRun({ seed: '1' })`; buy `auto_feeder` linked `H-001` via
`buy_automation`; bind `R-feed` via `set_automation`; then advance 30 full days
(4 `endPhase` calls per day, reaching `day 31 morning`, ticks 120), recording
each Night's rule execution and condition delta.

Result: `observedNights: 30, appliedNights: 30, wearCharged: 30,
noWearOnApplied: 0, doubleWearNights: 0, unexplainedWearNights: 0,
finalConditionPct: 70`. Feed moved 2,000 → 1,446 kg over the first five Nights
(120 kg/Night for 60 layer head), as expected.

### Day-365 → year-1 boundary (`probes/probe-08-year-boundary.seed1.ts` + `.out`)

Same purchase/binding, clock moved to `{yearIndex: 0, day: 365, phase:
'morning', ticks: 1456}`, then four phases per step:

- day-365 Night: `applied: true`, condition 100 → 99, annual maintenance
  180,000 ¢ posted for year 0 (`lastMaintenanceYearIndex: 0`), clock rolls to
  year 1 day 1;
- year-1 day-1 Night: `applied: true`, condition 99 → 98, annual maintenance
  180,000 ¢ posted for year 1 (`lastMaintenanceYearIndex: 1`);
- replaying `chargeAutomationAnnualMaintenance` for the same year adds no
  posting (annual-maintenance postings stay at 2).

### Shorter settlement probes

- `probe-02`: Night 1 posts `Automation annual maintenance` **330,000 ¢** once
  (`utilities` debit / `cash` credit) and `Automation labour upkeep` **1,350 ¢**
  (`labor` debit / `cash` credit).
- `probe-04`: `service_automation` at 0% posts one repair charge (180,000 ¢)
  and restores 100; a repeat is refused with no charge.
- `probe-03`: an outage suppresses the effect and the wear; the outage Night
  log shows `power_unavailable` for each rule/asset.

## Settlement contracts

- **Wear** is durable state (`AutomationAssetState.conditionPct`,
  `automation-assets.ts:44`), not a ledger posting. A sale
  (`sellAutomationAsset`, `automation-assets.ts:602`) realizes
  `capitalCents × conditionPct / 100`, so the wear charge reaches cash at exit.
- **Annual maintenance** is year-stamped by `lastMaintenanceYearIndex`
  (`chargeAutomationAnnualMaintenance`, `automation-assets.ts:471–547`), so a
  Night replay or a second scheduler tick cannot double-bill the same year. On
  the first Night of a year the fee posts once per installed asset; a mid-year
  purchase is pro-rated by days remaining.
- **Residual labour** is billed once per farm day under the ledger once-key
  `automation-labour-upkeep:<yearIndex>:<day>` (`automation.ts:296`), so a
  replayed Night cannot post twice.
- **Effects** that move value post through the existing ledger:
  egg collection, grain-drying fuel (`postOnceKeyedLedgerEntry` with the
  batch once key), and feed value moved from the lot to the herd reserve
  (no ledger posting; value travels with the inventory).
- **Idempotent Night effects**: egg lot id per scope/day; drying batch once key
  checked with `hasLedgerOnceKey`; milking clock stamp; `wornAssets` in
  `runNightAutomations` blocks a second execution in the same Night.

## Reference artifact note

`docs/reference/scripted-year-baseline.json` records a NAV lens
`storm-outage-automation-farmer` (seed 3) but contains no automation-asset
condition or wear evidence. The scripted reference driver does not buy
automation assets, so year-scale automation evidence in this report is
probe-only.

## Settlement defects

- The generator's second wear writer (`wearGeneratorSwitch`,
  `power-system.ts:401`) means the durable condition record can lose **two**
  points in one outage Night; it is not a ledger double-charge but a
  double-wear settlement (F1).
- `get_automation_status` does not expose the Night log or a wear delta (F4).

