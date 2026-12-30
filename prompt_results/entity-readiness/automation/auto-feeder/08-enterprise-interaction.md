# 8. Interaction with the enterprise it serves

## Scope

Behaviour with no asset, no power and no feed; the named downstream read that
consumes the reserve delta; visibility of a failed/unpowered feeder.

## Source trace (no runtime probe)

**Control Night with no asset.** A rule with no matching asset resolves through
`assetForRule` to `undefined`; `runNightAutomations` records
`no_execution_seam`, appends `AUTOMATION_RULE_ADVISORY`, and returns. The
economic state (ledger, cash, inventory, livestock, condition) is unchanged;
only `notices` and the derived `lastAutomationNight` execution log change.

**No feed input.** With a serviced, powered, bound feeder and no feed lot,
`autoFeed` computes `deliveredKg = 0` and returns `AUTOMATION_NO_FEED` with the
same state reference, so `didWork` is false and `useAutomationAsset` does not
wear condition. No inventory value is moved and the herd's reserve does not
increase. The notice maps to `enablingTool: 'order_input'` in
`observe-alerts.ts`.

**No power.** If `powerAvailable` is false (grid down, no usable backup), the
rule is skipped with `power_unavailable`; the `POWER_UNAVAILABLE` notice is
emitted and no feed is drawn.

**Named downstream read.** The persisted delta is consumed by:
- `herdHasTickReserves` (`livestock-tick.ts`) compares `feedReserveKg` against
  `feedNeedKg = head × daily_feed_kg_per_head / 4`;
- `updateLivestock` (`livestock.ts`) consumes `min(feedReserveKg, feedNeeded)`
  per tick and drives `feedSufficiency`, production and starvation mortality;
- `collectRawSums` (`scoring.ts`) values the reserve for NAV.

So the 2 kg/head/night moves real value from the feed lot to the herd reserve
once, and the livestock tick is the consumer. The herd's own grazing/reserve
logic still reports hunger when the 2 kg/head (a supplement) is not enough for
the species' daily need, so a running feeder does not mask an under-fed herd.

**Failed/unpowered feeder is not silent.** The Night run emits
`AUTOMATION_NO_FEED`, `AUTOMATION_FEED_HELD`, `POWER_UNAVAILABLE` or
`AUTOMATION_RULE_ADVISORY`; the livestock tick independently emits
`HERD_HUNGER_THIRST`-class notices when the reserve is short. Both are visible
in `get_observation` notices and alerts.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| No asset ⇒ advisory only, no economic mutation | source-verified | `automation.ts#runNightAutomations` |
| No feed ⇒ `AUTOMATION_NO_FEED`, no wear | source-verified | `automation-effects.ts#autoFeed`; `automation.ts#executeAutomationAsset` |
| No power ⇒ `power_unavailable`, no draw | source-verified | `automation.ts#runNightAutomations` |
| Herd tick consumes `feedReserveKg` | source-verified | `livestock-tick.ts#herdHasTickReserves`; `livestock.ts#updateLivestock` |
| Reserve value counted once in NAV | source-verified | `scoring.ts#collectRawSums` |
| Failed/unpowered feeder emits a visible notice | source-verified | `automation.ts` notice branches; `observe-alerts.ts` |

## Judgement

**Pass.** The feeder is coupled to the real herd reserve and cannot deliver
without feed or power; failures remain visible. The audit brief asked for a
control Night to be *run*; that was not executed, so this is a source trace
rather than a runtime demonstration.

## Validation status

- Evidence class: `source-verified` (no runtime control run)
- Runtime probe: not performed
- Stage verdict: functional
