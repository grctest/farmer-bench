# Stage 5 — Effect on persisted state

**Verdict: Partially functional.** The `robotic_milker` Night branch does mutate real herd state, but it is a stamp-only seam, and after the herd's first collect the stamp is overwritten by the livestock Night tick while the asset still wears (RM-02, RM-05).

## The effect

`src/farmbench/engine/automation-effects.ts#applyAutomationEffect` dispatches `case 'robotic_milker'` to `autoMilking(state, clock, linkedId)`.

`autoMilking`:

1. Selects herds with `scopedHerds(state, linkedId, milkableDairyHerd)`, i.e. the asset's linked herd or every herd, filtered by `milkableDairyHerd`.
2. `milkableDairyHerd` requires `speciesId === 'dairy_cow'`, `head > 0`, and `!dairyDryOffDue(lactationDay)`. `dairyDryOffDue` is `dayInMilk >= 245` (`calibrated-livestock.ts#DAIRY_DRY_OFF_LACTATION_DAY`), and `lactationDay` is clamped to 0–305 before the check.
3. Computes `changed` = herds whose `missedMilkings !== 0`, `lastMilkDay !== clock.day` or `lastMilkYear !== clock.yearIndex`.
4. If `changed` is empty it returns the **same state object** and no notes, so the Night caller does not wear the asset.
5. Otherwise it stamps only `missedMilkings: 0`, `lastMilkDay: clock.day`, `lastMilkYear: clock.yearIndex` on the changed herds, and emits one `AUTOMATION_MILKING_DONE` note that says it “creates no milk lot” and that `collect` with parlor-or-robot, withdrawal, SCC and tank gates remains required.

What it does **not** touch: `productUnits`, `milkingsToday`, `lastMilkingOrdinal`, `tankTempC`, `scc`, `mastitis`, `lactationDay`, inventory, cash or the ledger.

## RM-03 / RM-M1: the historical “stamps dry and zero-head herds and always reports work”

Refuted in current source for the literal claims:

- Dry herds are filtered by `dairyDryOffDue`.
- Zero-head herds are filtered by `head > 0`.
- A herd already stamped reports no work (`changed.length === 0` returns the input state and no notes), and `executeAutomationAsset` computes `didWork` from `effect.state !== state` and from non-no-op notes, so no wear occurs.

A residual variant remains: a herd with `lactationDay` 0 (never calved, or fresh) is not “dry”, so it is stamped and suppresses missed-milking risk. That is a Low-severity scope nuance, not the historical claim.

## RM-05: the stamp is overwritten in the same Night

Ordering: the scheduler system (index 3) runs before livestock (index 5) in `tick.ts#CANONICAL_SYSTEM_ORDER`, and both use the same `completedClock`. So the robot stamps first and `livestock-tick.ts` then recomputes `missed` for the same herd-day:

```
let missed = herd.missedMilkings ?? 0;
...
if (herd.milkingsToday === undefined) {
  missed = todayOrd - lastMilked > 1 ? Math.min(3, missed + 1) : 0;
} else {
  const sessionsDone =
    herd.lastMilkingOrdinal === todayOrd
      ? Math.max(0, Math.min(milkings, herd.milkingsToday))
      : 0;
  missed = Math.min(3, Math.max(0, milkings - sessionsDone));
}
```

`milkingsToday` is set by every dairy collect (`registry-livestock.ts`, `lastMilkingOrdinal` alongside it) and then **reset to 0, not deleted**, at the end of every Night (`livestock-tick.ts`: `...(herd.milkingsToday === undefined ? {} : { milkingsToday: 0 })`). No source path deletes it. Consequences:

- Before the herd's first ever collect, `milkingsToday` is `undefined`, the robot's stamp makes `todayOrd - lastMilked = 0`, and `missed` stays 0. The robot works.
- After the first collect, `milkingsToday` is defined (0 or more) forever. The robot's stamp is recomputed to `missed = milkings - sessionsDone` (2 on a no-collect day, 1 after a single session). The stamp has no persisted effect.
- Wear is decided *before* the livestock tick (`executeAutomationAsset` → `useAutomationAsset`), so the asset still loses a condition point and the 1.5 h labour upkeep is still charged for a benefit that no longer survives the tick.

The same overwrite means the `AUTOMATION_MILKING_DONE` message (“stamped all scheduled milkings”) can be false for the persisted state.

## The milk authority: `collect`

Milk is minted only by `manage_livestock action:collect` (`src/farmbench/tools/livestock/registry-livestock.ts`):

- **Equipment gate:** a delivered `milking_parlor` machine or `assetForRule(state, 'set_milking', herd.id)`; otherwise `PREREQUISITE` with `prerequisite: milking_parlor`, `enablingTool: buy_machine`.
- **Bound tank:** if `herd.tankMachineId` is set, `bulkTankServiceable` must pass, else `COOLER_UNAVAILABLE`.
- **Holds/screens:** `milkHoldStatus` → `MILK_HOLD`; `antibioticScreenPositive` → `ANTIBIOTIC_SCREEN_POSITIVE`.
- **Withdrawal:** `checkLivestockSaleAllowed` and `saleGateForHerd` → `WITHDRAWAL_BLOCKED` / per-cow gate.
- **Quality:** `milkAndBlock` (withdrawal/SCC 400/tank temperature) → `SCC_DUMPED`, `COOLER_FAILURE`; components and SCC discount via `milkComponentPricing`.
- **Lot:** a ledger-neutral inventory lot `LIV-<herd>-<year>-<day>-<phase>-<n>` at catalog value; component pricing settles at sale.

No claim in this audit says the robot directly creates milk. The robot's only production influence is indirect: the stamp suppresses the missed-milking yield factor (`livestock-tick-helpers.ts#productUnitsPerHead` multiplies by `missedMilkingFactor(min(3, missed))`) and the missed-milking mastitis risk, and RM-05 limits that to pre-first-collect days.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| `robotic_milker` branch runs `autoMilking` | source-verified | `automation-effects.ts#applyAutomationEffect` |
| Dry and zero-head herds are excluded | source-verified | `automation-effects.ts#milkableDairyHerd`; `calibrated-livestock.ts#dairyDryOffDue` |
| No-op returns the input state and no notes | source-verified | `automation-effects.ts#autoMilking` |
| Only the milking clock is stamped; no milk lot or inventory | source-verified | `automation-effects.ts#autoMilking` |
| Milk authority remains `collect` with its gates | source-verified | `registry-livestock.ts` collect path |
| Missed milkings reduce yield and raise mastitis risk | source-verified | `livestock-tick-helpers.ts#productUnitsPerHead`; `dairy-operations.ts#missedMilkingFactor`, `#mastitisRiskFromMissedMilking` |
| `milkingsToday` is persisted as 0 and overwrites the stamp | source-verified | `livestock-tick.ts` Night dairy block and final herd patch; `registry-livestock.ts` collect patch |
| Scheduler runs before livestock | source-verified | `tick.ts#CANONICAL_SYSTEM_ORDER` |

## Findings

- **RM-02 (Medium, open)** — the effect is a stamp, not a milk-production change.
- **RM-03 (Resolved/refuted)** — dry and zero-head herds are no longer stamped, and a no-op no longer reports work.
- **RM-05 (High, open)** — the stamp is overwritten once `milkingsToday` is defined, while wear and labour upkeep still occur.
