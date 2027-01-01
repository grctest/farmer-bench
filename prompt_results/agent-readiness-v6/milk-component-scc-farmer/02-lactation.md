# 02 — Lactation

## Scope

Trace daily milk, milking frequency, the 305-day lactation, dry-off
economics/timing, automatic dry cows, and the milking-parlor or robotic-milker
prerequisite.

## Stage verdict

**Partially functional (source-verified).** The Wood curve, 2×/3× frequency,
245-day dry-off, automatic dry-off and the parlor/robot prerequisite are all live.
One exported helper is dead (MC-07), and two live actions (`dry_off`,
`set_milking`) are undiscoverable in the advertised action vocabulary (MC-10).

## Evidence matrix

| Gate | Public surface | Registration → availability | Handler / engine | Persisted state | Evidence |
|---|---|---|---|---|---|
| Exposed | `manage_livestock action=collect product=milk` | `livestockToolEntries` (`livestock.ts`), phase `M/A/E`, `available: state.livestock.length>0`, prerequisite `livestock` | `manageLivestock` → `collectLivestock` (`registry-livestock.ts`) | `herd.productUnits`, `herd.lastMilk*`, `herd.milkingsToday` | source-verified |
| Exposed | `manage_livestock action=set_milking` | husbandry action table (`registry-livestock-husbandry.ts#setMilkingLivestock`) | sets `milkingsPerDay` 2 or 3 | `herd.milkingsPerDay` | source-verified |
| Exposed | `manage_livestock action=dry_off` | husbandry action table (`dryOffLivestock`) | `shouldDryOff` (>=245), `dryOffEconomics` (>=200) | `herd.lactationDay=305`, `productUnits=0` | source-verified |
| Reachable | milking prerequisite | `collectLivestock`: delivered `milking_parlor` machine OR `assetForRule(state,'set_milking',herd.id)` robot; else `PREREQUISITE` (`buy_machine`) | `machineDelivered`, `assetForRule` | machine state | source-verified |
| Executed | daily milk accrual | `productUnitsPerHead` (`livestock-tick-helpers.ts`) called from `advanceHerdForTick` | `dailyMilkKg` → `woodLactationYieldLbPerDay`, `missedMilkingFactor`, dump share, `machineWorkRateFactor(parlorCondition)` | `herd.productUnits` | source-verified |
| Effective | 305-day curve / dry-off | tick: `dairyDryOffDue(lactationDay)` at 245 stops milk; `newlyDry` notice | `dairyDryOffDue`, `shouldDryOff` | `herd.lactationDay`, `DRY_OFF` notice | source-verified |
| Effective | dry-off economics | `dryOffLivestock` returns `milkForgoneKgPerDay`, `feedSavedKgPerDay`, `feedSavedCentsPerDay` | `dryOffEconomics` | none persisted | source-verified |
| Observable | dry-off / rebreed alerts | `enterpriseAlerts` `dairy:<id>:dry_off`; tick `REBREEDING_OVERDUE` | `dairyDryOffDue`, `rebreedingStatus` | derived | source-verified |

## Trace detail

- **Daily milk:** `productUnitsPerHead` calls
  `dailyMilkKg({daysInMilk, peakYieldKg, scc, mastitis}, milkings)` which converts
  peak yield from kg to lb, applies `woodLactationYieldLbPerDay` (b=0.2, c=0.0035,
  peak inside days 50–60) and a 1.15× factor for 3× milking. It then applies
  `missedMilkingFactor`, `(1 - tankDumpShare)`, feed/ration and parlor-condition
  factors and divides by 4 so the four daily ticks accrue one day's milk.
- **Frequency:** `setMilkingLivestock` disallows anything but 2 or 3 and returns a
  note; the tick raises mastitis pressure from 0.004 to 0.008 for 3×
  (`advanceHerdForTick`).
- **305-day lactation:** `CALIBRATED_DAIRY.lactationDays = 305`,
  `dryPeriodDays = 60`; `dairyDryOffDue` is `dayInMilk >= 245`; the tick sets
  `dryCow` and stops production at 245, returning a `DRY_OFF` notice on the
  transition (`newlyDry`).
- **Manual dry-off:** `dryOffLivestock` requires species `dairy_cow`, refuses a cow
  already dry (`shouldDryOff`), refuses before 200 days in milk (`economics.eligible`),
  then sets `lactationDay=305`, clears `productUnits`, lowers mastitis by 1 and
  clamps SCC to 300. It reports foregone milk and saved feed.
- **Automatic dry cows:** the tick is the hard authority; no tool call is required.
- **Prerequisite:** `collectLivestock` resolves a delivered `milking_parlor` (or a
  bound robotic milker via `assetForRule`); a missing parlor returns
  `code: PREREQUISITE`, `prerequisite: 'milking_parlor'`, `enablingTool: 'buy_machine'`.
  A parlor lease expiry returns `PREREQUISITE` with `lease_machine`.
- **Rebreeding:** `finalizeHerdTick` calls `rebreedingStatus` and raises
  `REBREEDING_OVERDUE` when `overdueDays === 60`.

## Gaps

- **MC-07 (Low):** `lactationCurveFraction` (`dairy-operations.ts`) is exported but
  never called (only occurrence is its own declaration); the live curve is
  `woodLactationYieldLbPerDay` through `dailyMilkKg`.
- **MC-10 (Low):** `dry_off` and `set_milking` exist in the husbandry action table
  but are absent from `MANAGE_LIVESTOCK_ACTIONS` and the tool description, so a
  native agent cannot discover them from the advertised enum (only via an alert).
- **Economic note (not a defect):** with no breeding, a herd bought at day ~0
  produces for 245 of the 365 days and then sits dry; the persona must buy cows
  already in lactation or breed to keep producing (not in scope for this audit).
- No fixed-seed 365-day runtime evidence exists — see [07-profit.md](07-profit.md).

## Post-remediation (2026-12-31)

- **MC-07 — fixed:** the dead `lactationCurveFraction` export was removed and its
  `lat.md/livestock.md` references updated; `woodLactationYieldLbPerDay` through
  `dailyMilkKg` is the sole live curve.
- **MC-10 — fixed:** `dry_off` and `set_milking` are now in
  `MANAGE_LIVESTOCK_ACTIONS`, so the exported action vocabulary advertises both.
