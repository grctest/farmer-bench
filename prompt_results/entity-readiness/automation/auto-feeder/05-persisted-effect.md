# 5. Effect on persisted state

## Scope

`applyAutomationEffect`'s `auto_feeder` branch: real 2 kg/head feed draw from
inventory, value conservation, quarantine gates and the downstream consumer.

## Source trace

`applyAutomationEffect(state, 'auto_feeder', clock, linkedId, seed)` delegates
to `autoFeed(state, linkedId)` in
`src/farmbench/engine/automation-effects.ts`.

`autoFeed`:

1. Without a linked herd returns `AUTOMATION_NO_HERD` with
   `enablingTool: 'set_automation'` and no state change.
2. Sums `herd.head` over the linked herd; `requiredKg = head *
   AUTO_FEED_KG_PER_HEAD` where `AUTO_FEED_KG_PER_HEAD = 2`.
3. Iterates `FEED_PRODUCTS = ['tmr-ration', 'cattle-grain', 'layer-ration',
   'hay', 'silage', 'soy-meal']`, taking `kg`-unit lots until the ration is
   met. Lots held by `isLotQuarantined(lot)` or
   `feedSafetyAssay(lot) === 'contaminated'` are skipped and reported.
4. Moves value rather than copying it: per-lot `quantity` and `valueCents` are
   reduced by the taken share; the herd's `feedReserveKg` increases by
   `2 × head × deliveryShare` and `feedReserveValueCents` by the allocated
   `valueTaken`.
5. Returns `AUTOMATION_FEED_DELIVERED` (and `AUTOMATION_FEED_HELD` when any
   lot was skipped); zero-quantity lots are dropped from inventory.

If no feed can be drawn, `keep` returns `AUTOMATION_NO_FEED` (mapped to
`order_input` in `observe-alerts.ts#NOTICE_TOOL_BY_CODE`) and the state is
unchanged.

Downstream consumption: `herdHasTickReserves` in
`src/farmbench/engine/livestock-tick.ts` checks
`(herd.feedReserveKg ?? 0) >= feedNeedKg`, and
`updateLivestock` in `src/farmbench/engine/livestock.ts` consumes
`Math.min(group.feedReserveKg, feedNeeded)` per tick. `collectRawSums` in
`src/farmbench/engine/scoring.ts` adds `feedReserveValueCents` to inventory NAV,
so the move from the feed lot to the reserve is value-neutral and counted once.

Scale of the ration: the 2 kg/head/night is a fixed engine constant, while the
animal catalog's daily feed need is 22 kg/head/day for dairy cows, 12 for beef,
10 for feedlot and 2 for sheep. At 40 head, one feeder supplies 80 kg/night
(29,200 kg/yr) — roughly 9–17% of a dairy/beef herd's daily ration. This is
by design of `AUTO_FEED_KG_PER_HEAD` but means the feeder is a supplement, not
a full ration; the herd's own tick still decides starvation.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `auto_feeder` branch calls `autoFeed` | source-verified | `automation-effects.ts#applyAutomationEffect` |
| 2 kg/head/night is drawn from `kg` inventory lots | source-verified | `automation-effects.ts#AUTO_FEED_KG_PER_HEAD`, `#autoFeed` |
| Quarantined/contaminated lots are excluded | source-verified | `autoFeed`; `livestock-depth.ts#isLotQuarantined`/`#feedSafetyAssay` |
| Inventory value moves to herd reserve, not duplicated | source-verified | `autoFeed` value split; `scoring.ts#collectRawSums` |
| Herd tick consumes the reserve | source-verified | `livestock-tick.ts#herdHasTickReserves`; `livestock.ts#updateLivestock` |
| No feed → `AUTOMATION_NO_FEED`, no mutation | source-verified | `autoFeed` early return; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` |

## Judgement

**Pass.** The effect is a real persisted state mutation, not a notice. It is
value-conserving and quarantine-aware. The fixed 2 kg/head ration under-serves
most species' daily feed needs, and the feeder does not verify feed suitability
by species (only product preference order); both are limitations rather than
contract violations of the audited constant.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional
