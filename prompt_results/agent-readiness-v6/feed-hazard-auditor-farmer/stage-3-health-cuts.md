# Stage 3 — Health cuts

**Goal:** verify feed-time hazard penalties and the Night active-lot downgrade reach
herd health, dairy product dumps and named notices through persisted
`feedLot`/`feedQuality` state.

**Evidence class:** `source-verified`. No runtime probe.

## Feed-time cuts (handler)

`src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`

- `healthPenalty` from `assessFeedHazard` is subtracted from `herd.healthPct`
  (`healthPct: Math.max(0, (baseHerd.healthPct ?? 100) - healthPenalty)`).
  Values: moldy 8, suspect 2, copper 12 (when not poisoned), acidosis 4,
  species cross-use 1.
- **Copper poisoning** (only reachable if `allowHazard === true`, which the dispatcher
  rejects → F4): `applyCopperPoisoning` subtracts a dose-dependent health penalty,
  reduces head by `deathsHead`, and writes `treatments`; the handler posts only the vet
  cost (`veterinary` debit / `cash` credit) and **no livestock book-value write-off**
  for the removed head (F4).
- **Dairy dump:** `MYCOTOXIN_RISK` + `dairy_cow` zeroes `productUnits` and
  `productUnitsByProductId` in the handler. This dump runs **only on the feed call**;
  the Night active-lot downgrade does not re-zero product units.
- **Persisted hazard provenance:** `feedLot.feedLotId` = lot id; `feedQuality.sourceId`
  = lot id; `feedQuality.qualityScore` re-derived from value; `feedLot.components`
  persisted (and `tmr-ration` mix composition is authoritative).

## Night active-lot downgrade (tick)

`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (line ~731):

1. Resolves the active lot from persisted state:
   `const hazardLot = state.inventory.find(lot => lot.id === (herd.feedLot?.feedLotId ??
   herd.feedQuality?.sourceId))`. This is state-derived; no caller label is read.
2. Builds `lotHazard` from:
   - `feedHazard(hazardLot.productId, feedNeedPerHead)` (ingredient probe → dead for
     catalog SKUs, F5),
   - `wetHolding` (`wetHoldingHours > wetHoldingLimitHours`),
   - `damp` (`moisturePct > 18`),
   - `spoilage` (`storageLossPct > 0.1`),
   - `copperMismatch` (sheep + `mineral-mix`, `assessCopperPoisoning`).
3. If `lotHazard`: `factor = feedHazardHealthFactor(probe.risk === 'high' ||
   copperMismatch ? 4 : 2, 1)` → `feedQuality *= factor`;
   `hazardHealthPenalty = (1 - factor) * 2`; `hazardMortality = (1 - factor) * 0.02`.
   With tolerance 1 and good risk 2 or 4, `feedHazardHealthFactor` clamps to 0, so
   `feedQuality` becomes 0 and the penalty is the full 2 health points / 0.02 mortality.

   Role of `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`:
   linear `max(0, 1 - (hazardPpb - tolerancePpb)/tolerancePpb)`; pure. Called only from
   the tick.
4. `herdSufficiency` (`src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`)
   subtracts `hazardHealthPenalty` from health and pushes `conditionOffset` downward
   (`targetOffset` includes `hazardHealthPenalty`).
5. **Named notice:** `feedHazardLotNotice` is called with the lot product id and
   `feedNeedPerHead`. It only emits when `feedHazardTrigger` fires — i.e. only when the
   ingredient probe matches the free-text hazard table. For real feed SKUs this never
   happens, so no `FEED_HAZARD_LOT` notice is emitted for damp, spoiled, wet-held or
   copper-flagged lots (F4/F5). `FEED_HAZARD_LOT` is also absent from
   `src/farmbench/engine/observe-alerts.ts` `NOTICE_TOOL_BY_CODE` and from the
   `HIGH_SEVERITY_NOTICE_CODES` / `MEDIUM_SEVERITY_NOTICE_CODES` sets, so even when it
   is emitted it is not projected into observation alerts and carries no enabling tool.

## Persisted state / invariants

- `HerdState.feedLot`, `HerdState.feedQuality` persist across ticks; the tick reads them
  and writes `healthPct`, `conditionOffset`, `feedReserveKg`.
- `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`)
  delegates to `assertLivestockState` etc.; there is no invariant tying
  `herd.valueCents` reductions from `applyCopperPoisoning` to a ledger write-off, so the
  unmatched write-down is not caught (F4).

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Feed-time hazard health penalty applied to `herd.healthPct` | `registry-livestock.ts#feedLivestock` | source-verified | pass |
| Dairy product dump on mycotoxin feed | `registry-livestock.ts#feedLivestock` (`productUnits: 0`) | source-verified | pass (feed-time only) |
| Night reads active lot from persisted `feedLot`/`feedQuality` | `livestock-tick.ts#advanceHerdForTick` (`hazardLot`) | source-verified | pass |
| Night downgrade scales `feedQuality` and health/mortality | `livestock-tick.ts#advanceHerdForTick` → `feedHazardHealthFactor` → `herdSufficiency` | source-verified | pass |
| `FEED_HAZARD_LOT` named notice emitted for a real hazardous lot | `livestock-depth.ts#feedHazardLotNotice`; `livestock-tick.ts#advanceHerdForTick` | source-verified | fail (F4/F5) |
| `FEED_HAZARD_LOT` projected to observation alerts | `observe-alerts.ts` notice maps | source-verified | fail (F4) |
| Copper-poisoning head loss written off to ledger | `livestock-nutrition.ts#applyCopperPoisoning`; `registry-livestock.ts#feedLivestock` | source-verified | fail (F4) |

## Gate verdict

**Effective:** partial — health and feed-quality penalties are real and persisted, and
the feed-time dairy dump works; the named hazard notice and the copper write-off do
not.
**Observable:** partial — no `FEED_HAZARD_LOT` alert; the only hazard signal visible
is the degraded `feedQuality` number on `get_herd_status` and the absence of a
narrative reason.

