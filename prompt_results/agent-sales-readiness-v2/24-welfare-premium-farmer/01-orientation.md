# 01 — Orientation: does `buildObservation` show welfare before marketing?

Stage question: before an agent markets anything, can it see the welfare score,
the 65 premium floor, the 50 minimum standard and the sale terms through the
public tool surface?

## Design intent

`lat.md/livestock-systems.md#Welfare and husbandry` defines one derived 0..100
welfare index: `WELFARE_MINIMUM_STANDARD = 50`, `WELFARE_PREMIUM_FLOOR = 65`,
`WELFARE_MAX_PREMIUM = 0.08`, with bands at `85/65/50/30`. The score is supposed
to be visible so an agent can see a sale term before committing a load.
`lat.md/livestock.md#Herds` says the herd detail carries the welfare band.

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` emits a top-level
  `welfareCertification` card built by
  `src/farmbench/engine/observe-views.ts#welfareCertificationView` (line 1392).
  It carries `minimumStandard: 50`, `premiumFloor: 65`, `premiumPct: 8`,
  `productIds` (`eggs`, `milk`, `wool`, `spent-hens`, …), `processorOutlets`
  (`prairie_processing`, `county_lockup`), and a per-herd slice with
  `{ herdId, speciesId, score, band, meetsStandard, premiumMultiplier, issues }`.
- The per-herd detail in `buildObservation` carries a `welfare` block built in
  `src/farmbench/engine/observe-alerts.ts` (line 5058): `score`, `band`,
  `premiumMultiplier`, `eligible`, `components` (`space/housing/health/bedding/
  scc/care/procedure/facility`) and `issues`.
- The card is **top level**, not inside `sales`, so the sales-slice budget
  (`SALES_SLICE_CHAR_BUDGET = 900`,
  `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER`) does
  not prune it.
- `buildObservation.opportunities` includes `id: livestock_processing,
  tool: send_to_processing` and `id: herd, tool: manage_livestock`.

## Runtime evidence (`--seed 1` dispatcher probe, arm `OBSERVE`)

```
welfareCertification.minimumStandard = 50
welfareCertification.premiumFloor    = 65
welfareCertification.herds[0] = {
  herdId: "H-001", speciesId: "layer", score: 80, band: "good",
  meetsStandard: true, premiumMultiplier: 1.034, issues: ["confined"]
}
herds[0].welfare = {
  score: 80, band: "good", premiumMultiplier: 1.034, eligible: true,
  components: { space:25, housing:12, health:20, bedding:6, scc:10,
                care:7, procedure:0.5, facility:10 }, issues:["confined"]
}
opportunities contains: livestock_processing -> send_to_processing,
                        herd -> manage_livestock
get_herd_status.herds[0].welfare = undefined
get_herd_status.herds[0].care  = { hasLedger:false, ... reasons:[...] }
```

## Verdict: pass, with gaps

- **Works.** The score, band, 65/50 thresholds, the per-herd premium multiplier,
  the covered product list and the processor outlet list are all present on
  `get_observation` before any sale. An agent can compute the expected price
  (`catalog base × welfareMultiplier`) without calling a sale.
- **Gap 1 (finding M-1, medium).** `get_herd_status` — the natural per-herd read
  tool that also exposes the care ledger and processor pickup risk — has **no**
  `welfare` block at all (probe: `getHerdStatusHasWelfare: false`). An agent that
  checks a herd with `get_herd_status` will see feed/water/bedding ages but not
  the score those feed into. The score only appears in `get_observation`.
  Fix: add the same `welfare` block to `get_herd_status`
  (`src/farmbench/tools/registry/foundation.ts`, the `get_herd_status` payload).
- **Gap 2 (finding L-1, low).** The `sales` slice carries no welfare fields
  (`salesWelfareFields: []`) and no egg/milk sale opportunity; the covered
  `productIds` and `processorOutlets` live only in `welfareCertification`. The
  agent must combine that card with `herds[].welfare`.
- **Gap 3 (finding L-2, low).** `welfareCertification.premiumPct: 8` is the
  **certification** premium (an enrolled program that also requires records and
  an audit) and sits next to `premiumFloor: 65`/`minimumStandard: 50` (the
  score-based multiplier, max 8%). Nothing in the card distinguishes the two
  premiums; an agent can read the 8% as the score premium.

## How to fix

1. `src/farmbench/tools/registry/foundation.ts#get_herd_status`: emit
   `welfare: { score, band, meetsMinimumStandard, premiumMultiplier, components, issues }`
   from `herdWelfare(state, herd)` (the same object `observe-alerts.ts:5058`
   already builds).
2. `src/farmbench/engine/observe.ts#WelfareCertificationObservation`: rename or
   document `premiumPct` as `certificationPremiumPct` and add
   `welfareScorePremiumMaxPct: WELFARE_MAX_PREMIUM` so the two are distinct.
3. Optional: add an `eggs`/`milk` line to `sales.saleableLots` when a matching
   lot exists, carrying `welfareMultiplier` and `enablingTool: sell_product`.
