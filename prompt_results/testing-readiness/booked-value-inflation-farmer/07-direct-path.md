# Settlement path: `sell_direct` (direct / CSA / food-hub channels)

## Purpose of this path

Direct-channel sale paying a standing-scaled premium over the engine quote,
with daily capacity limits, packing labour and optional certification gates.
Caller-supplied prices are ignored.

## Design and code anchors

- `lat.md/marketing-channels.md#Direct channels` — premium is scaled by
  standing/100; the channel price is handed to `settledLotPriceCents` so standing
  applies once.
- `lat.md/design-decisions.md#Gameability resistance` — caller economics never
  mint cash.
- `src/farmbench/tools/registry/market-channels.ts` — `sell_direct`.

## Evidence class

`runtime-probed` (seed `1`) and `source-verified`.

## Probe sequence and results

Baseline: 100 bu corn lot, `valueCents` 1e12, channel `direct_csa` (22%
premium, standing 50 → 11%), quote 460 c/bu.

| Case | Call | Code | Observed |
|---|---|---|---|
| Forged price / value / grade | `priceCents: 1e9`, `valueCents: 1e9`, `grade: "US No. 1"` | `OK` | `priceCentsPerUnit: 511` (= 460 × 1.11), `revenueCents: 51,100`, `cashDelta: 46,600` (51,100 − 4,500 labour), `ignoredArgs: ["priceCents","valueCents","grade"]` |
| State grade `sample`, caller `grade: "US No. 1"` | `grade: "US No. 1"` | `OK` | applied `grade: "sample"`, `priceCentsPerUnit: 434` shown, revenue settled 39,100 c (clamped to sample quote by `sellSpotLot`) |
| Unsupported channel crop | unknown crop | `VALIDATION_ERROR` | "channel does not accept this crop", no cash moved |

`ignoredInputArgs` in `market-channels.ts` includes `FINISHED_GOOD_PRICE_ARGS`,
`IGNORED_SALE_PRICE_ARGS`, `grade` and `gradeId`; the handler filters the input
keys and echoes them as `ignoredArgs`. The channel premium is computed from the
catalog (`channel.price_premium_pct`) and persisted standing, then handed to the
shared `settledLotPriceCents`.

## Verdict

**Pass.** The direct premium is engine-derived; caller price, value and grade
labels are echoed and ignored. No forged amount reaches cash.
