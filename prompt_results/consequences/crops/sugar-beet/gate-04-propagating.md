# Gate 4 — Propagating (sugar_beet)

Verdict: **Partial.** Rotation and weed pressure propagate to the following crop, but clamp rot and
frost do **not** spread between co-stored lots, and there is no feed-buyer outlet for refused beet.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `plant_field` of the next crop; `manage_storage`; `donate` | source-verified |
| Registration/availability predicate | standard registry; `donate` order 87, phase `M/A/E` | source-verified |
| Handler | `createPlantingWorkOrder`, `storageToolEntries`, `donate` | source-verified |
| Engine mutation | `refinedRotationQualityFactor` → `managementQuality` on the successor stand; `advanceWeedSeedbank` in `soil.ts`; per-lot clamp decay | source-verified |
| Scheduler/Night caller | agronomy tick (`agronomy.ts:2038`), Night inventory pass | source-verified |
| Persisted state | `field.fieldHistory` (last 4 seasons), `weedSeedbank`, each lot's `storageQuality` | source-verified |
| Observation/alert | rotation warning `rotation_interval_short:sugar_beet:…`, plow obligation alert, root holding alert | source-verified |
| Recovery action | rotate away, till, protect/sell clamp lots, donate | source-verified |
| Buyer/disposal gate | spot/forward for sound lots; `donate` for sound unsellable lots; no feed-mill channel includes sugar beet | source-verified |
| Ledger/NAV settlement | Successor yield fitness; donation neutralizes NAV and books no cash | source-verified |
| Exact source symbol | `ROTATION_INTERVAL_YEARS` (`sugar_beet: 3`), `rotationPathogenPressure`, `refinedRotationQualityFactor`, `binMixingSpoilageShare`, `unharvestedCarryoverFitnessFactor`, `PLOW_OBLIGATION_HISTORY_MARKERS` | source-verified |

## Spread paths that work

- A second sugar-beet crop inside three years takes a rotation penalty
  (`ROTATION_INTERVAL_YEARS.sugar_beet = 3`, consecutive/root-repeat factors in
  `refinedRotationQualityFactor`, plus `rotationPathogenPressure` which is same-crop for beet).
- Weed seedbank accrues in soil and reaches the successor.
- A harvested beet season sets `plowRequiredNext`, which is a hard prerequisite for the follower
  (`PLOW_REQUIRED`) and is surfaced by a high-severity alert.

## Spread paths that do not work

- **No clamp contagion.** `binMixingSpoilageShare` and the co-stored risk stamps run inside the
  `market-system` per-lot loop, which returns early for root weight units:
  `if (rootLot) return lot;`. A rotten beet lot cannot heat or spoil its neighbours; each clamp lot
  decays independently.
- **No feed diversion.** The feed-mill/direct channels in `markets.json` do not list `sugar_beet`;
  `sell_product` redirects crop lots to `sell_spot`/`sell_direct` and `sell_direct` has no beet
  channel. The only non-sale disposal is `donate` (no cash, NAV neutralized).
- **No frost/rot propagation across fields.** Off-farm spread is explicitly out of scope
  (`OFF_FARM_SPREAD_SCOPE`), and clamp state is per lot.

Gate 4 is **Partial** because two of the prompt's required spread paths (clamp neighbours, feed
buyers) have no live caller for sugar beet.
