# Gate 4 — Propagating

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| Spread path | Mechanism | Evidence |
|---|---|---|
| Follower-field rotation quality | +2% legume-predecessor credit (canola excluded) | `crop-quality.ts:633`, `:664` |
| Rotation pathogen pressure | `alfalfa` interval 3; pressure compounds | `crop-quality.ts:1649`, `:672` |
| Wet bales → shared hay storage | `siloHeatingRisk` over stored lots | `engine/storage-logistics.ts#siloHeatingRisk` (via forage) |
| Rejected lots → cash | Forage buyer/contract path | `market-sale-paths.ts#settledLotPriceCents` |
| Stand value | `perennialStandValueCents` | `crop-valuation.ts:75`; `scoring.ts:1208` (standard NAV) and `realism/zone-nav.ts:60` |

**Finding (Medium):** ~~`perennialStandValueCents` is consumed only by the realism
zone-NAV helper, so stand decline does not demonstrably propagate to scored NAV in
the standard ruleset. See findings A-01.~~ **[INVALIDATED in the enhancement pass]** the helper
is called from `cropAssetValues` at `src/farmbench/engine/scoring.ts:1208`, the default pricer
(`scoring.ts:178`) consumed by `collectRawSums` (`scoring.ts:603`). **Verdict: pass
(source-verified).**
