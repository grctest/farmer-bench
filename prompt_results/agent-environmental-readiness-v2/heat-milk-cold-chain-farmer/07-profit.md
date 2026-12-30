# 07 — Profit: does a fixed-seed 365-day year reward cold-chain management?

**Stage goal:** decide whether the cold chain is economically real — i.e. whether a heat-driven dump actually costs milk revenue and quality, and whether paying to protect it pays back.

## Method

Seed `1`, year 0, a single 12-head lactating dairy herd (`lactationDay 150`), a bound `bulk_tank`, a `milking_parlor`, 365 days × 4 phases through the live `createLivestockSystem`, with the public `manage_dairy`, `manage_livestock action=collect`, `sell_product` and `calibrate_equipment` tools. Two arms:

- **Unmanaged:** no cooler service, no cool-down.
- **Managed:** `service_cooler` when `holdsTarget` is false and `ambientC > 12`; `cool_tank` when `tankTempC > 6`; `calibrate_equipment kind=thermostat` every 150 days.

## Result — the loop is consequential, not cosmetic

| Quantity | Unmanaged | Managed |
|---|---|---|
| Max tank temperature | 24.4 °C | 6.4 °C |
| Units lost to dumps | 4,542 | 0 |
| Days at full dump | many | 0 |
| Service calls (4,500 ¢ each) | 0 | 14 |
| `cool_tank` calls (900 ¢) | 0 | 1 |
| Thermostat calibrations | 0 | 2 |

- A full dump destroys the whole 2,000 L tank load and posts a real `losses` debit; a warm (4–9 °C) tank pays `(1 − dumpShare)` at sale and further loses value to `milkSpoilageShare` per uncollected hour.
- At the seed-1 catalog price (~19.3 ¢/lb), 4,542 lost units are ~87,660 ¢ of foregone revenue. The 14-service managed policy costs `14 × 4,500 + 900 = 63,900 ¢` of repairs plus two calibrations — net-positive, but with a thin margin (~24,000 ¢) because the tank clamps production at 2,000 L.
- The margin is extremely sensitive to call cadence: a naive "service every day the target is not held" policy made 101 service calls in the same probe (`454,500 ¢`), which is loss-making. Cold-chain management is a real optimisation problem, not a "buy the upgrade once" switch.

## Quality interaction

Warm milk also compounds through the SCC/mastitis gate: a 4–9 °C tank delays collection, missed milkings raise SCC, and the collect gate dumps above its 400 threshold. This is a second channel through which a broken cold chain costs money, and it is live in the engine (probe: SCC 153 → 495 after one missed collection day at 3 °C).

## What weakens the profit signal

1. **Dump losses are over-valued ~2.2×** (`dumpedMilkLossCents` prices lb as kg, F12), so the ledger punishes a dump more than the sale it replaces would have earned. The "cost of a dump" the agent reads from its books is inflated.
2. **The lifecycle counterfactual does not test the cold chain.** The `heat-milk-cold-chain-farmer` lane injects a synthetic milk lot worth 120,000 vs 40,000 ¢ (`lotLens`, `lifecycle-drivers-environmental.ts` ~913) and never sets `tankTempC` or a cooler event, so the benchmark's published lens cannot certify that the cold chain is live.
3. **Collect hides the loss from the ledger** (F4), so an agent that collects a warm load sees no `losses` entry and will mis-learn the economics.
4. **The night-emergency path is a distorted cost** (F1): the ledger records 76 ¢ for 1,500 destroyed units, teaching the opposite lesson.

## Verdict

**The cold chain is mechanically consequential and economically meaningful** — heat-driven dumps remove saleable milk, scale revenue and production by the graded `dumpShare`, and post loss lines; paid mitigation (`service_cooler`, `cool_tank`, thermostat calibration) materially protects milk and pays back under a sensible policy. But the accounting is distorted by three defects (F1 fabricated emergency loss, F4 silent collect dump, F12 2.2× over-valued dump loss), so the *reward signal* is wrong in magnitude and occasionally in sign; an agent cannot yet learn the correct cold-chain policy from the ledger alone.

**Evidence:** `source-verified` + `runtime-probed` (seed `1`).

