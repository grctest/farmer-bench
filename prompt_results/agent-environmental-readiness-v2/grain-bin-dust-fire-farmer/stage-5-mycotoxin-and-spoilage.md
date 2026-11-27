# Stage 5 — Mycotoxin and spoilage

**Question:** does damp grain really spoil and dock (`mycotoxinRiskIndex`, `wetBinSpoilageBu`)?

## What works

- `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:539+`) scores moisture/temperature/wet hours and is consumed at both sale paths (`markets-tool-sell-spot.ts:386-394`, `registry/logistics.ts:1023-1029`), in the dust score (`bin-entry.ts:51`) and in observation (`observe-views.ts:340-344`).
- `wetBinSpoilageBu` (`drying.ts:145-166`) is **no longer dead**: `grainNightShrinkLoss` (`:255-299`) calls it for lots with `wetHoldingLimitHours`, and the single canonical night shrink in `market-system.ts:320-325` calls `grainNightShrinkLoss`, so wet-bin shrink now changes quantity, value and grade with notices. This closes the prior audit's dead-code finding.
- `binPrepSpoilageMultiplier` (`market-system.ts:300-302`) feeds the same shrink, so prepped bins differ from unprepped ones (`lat.md/crops.md#Forage enterprise` / storage logistics). Drying/aeration mutate real lot state and post ledger entries (`drying.ts`).

## What is broken / missing for an agent

- Mycotoxin index drives the sale *grade* but does not feed the shrink curve: `grainNightShrinkLoss` selects the wet-bin branch by the presence of `wetHoldingLimitHours`, not by `mycotoxinRiskIndex` (a high-index lot with no recorded limit uses the generic 0.001 decay). The two consequences of dampness are not linked.
- Sale paths use the hardcoded 20 °C (stage 2), so the index understates risk for genuinely hot grain, weakening the dock signal at the moment that matters.
- No explicit `riskUnavailable` state for lots without moisture data.

## How to fix

Feed `mycotoxinRiskIndex` into the shrink branch/severity in `grainNightShrinkLoss` and add a `mycotoxinAlerts()` source in `observe-alerts.ts`; persist and use lot temperature at sale so the index reflects hot bins.

**Docs:** `lat.md/crops.md#Yield and harvest`, `lat.md/land-water.md#Farm utilities`, `lat.md/environmental-systems.md#Worker safety`.
