# Prompt 59 — The florist-direct-bunch farmer

Audit of `prompts/sales-prompts/59-florist-direct-bunch-farmer.md` under the narrow
standing-priced florist direct-channel lens: a season agent cuts flower stems, bunches
them into dated graded lots, sells only `florist_a/b/c` bunches to `florist_direct`,
pays bunching labour, watches buyer standing, and is rejected if it supplies a forged
price or a cull grade.

Re-derived against the current tree (2026-12-30) with source tracing, live-caller
resolution and fixed-seed `--seed 1` / `--seed 2` dispatcher probes.

## Verdict (post-implementation, 2026-12-31)

**Enforced.** Every finding in this lens is fixed and verified in the current tree.
The florist bunch sale settles the standing-scaled premium, debits bunching labour,
enforces the accepted-grade gate and the 2,400-bunch/day cap, observes the direct
channel terms before a sale, reports live capacity after a sale, counts the labour in
the flower-enterprise budget, and refuses a cull lot without mutating balances. The
second annual-demand path now shares the same premium, standing, labour and daily
counter, and the cull outlet named by a refusal is reachable. A 30-day fixed-seed
season probe shows standing climbing 50 → 100 with 30/30 successful daily sales.
Full 365-day season was not ticked (per task instruction not to run 365-day sweeps);
the 30-day short-form season probe is recorded in `probes/probe-florist-season.seed1.ts`.

F1 and F2 were already fixed in the shared tree by the direct-channel work; this
report keeps those fixes intact. F10 (catalog provenance `estimate`/`low`) is a
documented calibration caveat, not a defect: neither florist channel claims a
calibrated buyer quote.

## Original audit verdict (pre-implementation)

**Partial — the bunch sale itself is real and settles, but the standing feedback loop,
the post-sale capacity readout, the enterprise budget and the observation surface are
broken or misleading.**

- **Works.**
  - `sell_direct` → `florist_direct` settles a real cash + inventory movement:
    100 `florist_a` bunches at 650 c base, standing 50 → `directPremiumPct(18,50)=9%`
    → **709 c/bunch**, gross `70,900 c`, bunching labour `6,000 c`
    (2 min × 100 @ 1,800 c/h), net cash `64,900 c`, `remainingCapacity 2300`.
  - The grade gate is real: a `florist_b` lot settles at 653 c (8% haircut), a `cull`
    lot to `florist_direct` is refused with `UNACCEPTED_GRADE` (and no mint).
  - A caller-supplied `priceCentsPerUnit: 99999` is ignored and echoed in
    `ignoredArgs: ["priceCentsPerUnit","price"]`; the settled price stays 709.
  - The 2,400-bunch/day channel cap binds: 2,400 sells, the next 1 bunch returns
    `CAPACITY_EXCEEDED` with `remaining: 0`; next day resets.
  - `get_market_channels` exposes `effectivePremiumPct`, `headlinePremiumPct`,
    `buyerStanding`, `capacity`, `remainingCapacity`, `saleUnit = bunch`,
    `accepted_grades`, `labour_minutes_per_unit` and `gateSatisfied`.
  - `markets.json` carries `florist_direct` and `flower_cull` for
    `cut_flowers`/`sunflower_flowers` in bunches, and `marketChannelsToolEntries`
    routes `sell_direct`; every direct-channel helper has a live caller.
- **Broken / missing.**
  1. **HIGH — every florist sale is scored late.** `sell_direct` creates no delivery
     booking, so `directDeliveryOutcome` returns `deliveredOnTime: false` and
     `directStandingDelta` always applies `-2`; seed-1 honest sale moves standing
     50 → 48. The on-time +2 credit is unreachable; only the blended sale score
     creeps.
  2. **HIGH — `get_market_channels` reports stale capacity after a sale.** After 100
     bunches sold it still reports `soldToday: 0`, `remainingCapacity: 2400`
     (the crop-scoped reader key omits the `:year:day` suffix the writer uses).
  3. **HIGH — the flower-enterprise budget omits direct-channel bunching labour.**
     `flowerEnterpriseBudget` labour line reads only `Flower cut labour (` /
     flower-cut postings, so after selling 174,450 c of bunches with 159,000 c of
     `Direct-market labour` posted it still reports `labourCents: 0`.
  4. **MEDIUM — `buildObservation` hides the florist channel.** `catalogues.channels`
     carries only id/name/type/cropIds; `sales.saleableLots[].enablingTool` is
     `sell_spot` (not `sell_direct`), and `opportunities` omits `sell_direct_channel`.
     The agent only discovers the channel through `get_market_channels`.
  5. **MEDIUM — a second forked flower price path.** `settle_florist_demand` sells
     held bunches at flat spot 650 c (no 18% premium, no standing, no labour, no
     2,400/day cap) and keeps its own per-year headroom separate from `sell_direct`.
  6. **MEDIUM — an off-grade rejection mutates cash.** `UNACCEPTED_GRADE` on a cull
     lot disposes 25 bunches at 25 c/bunch (−625 c) and removes inventory; the
     response does not name the `flower_cull` outlet.
  7. **MEDIUM — `flowerLotMassPathRefusal` has zero live callers.**
  8. **GAP — no 365-day season probe** (time-capped): the per-day loop is proven
     by direct dispatcher probes, not an end-to-end season.

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Source symbol anchors | source-verified | 14 helpers resolved, 1 dead (`flowerLotMassPathRefusal`) |
| Catalog wiring | source-verified + runtime | `florist_direct`/`flower_cull` load and route |
| Fixed-seed dispatcher probe | runtime-probed (seed 1, seed 2) | cash, grade, price, cap, labour settle; standing always −2 |
| 365-day season | not run | blocked — recorded as gap |

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-accepted-grades.md](stage-2-accepted-grades.md)
- [stage-3-standing-premium.md](stage-3-standing-premium.md)
- [stage-4-daily-bunch-capacity.md](stage-4-daily-bunch-capacity.md)
- [stage-5-bunching-labour.md](stage-5-bunching-labour.md)
- [stage-6-standing-feedback.md](stage-6-standing-feedback.md)
- [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Probe

Run with seed 1 (and seed 2 for direction stability):

```sh
bun run prompt_results/agent-sales-readiness-v2/59-florist-direct-bunch-farmer/probes/probe-florist-direct.seed1.ts 1
```

Outputs: `probes/probe-florist-direct.seed1.output.jsonl`,
`probes/probe-florist-direct.seed2.output.jsonl`.
The probe injects flower lots (a valid cooler is built first) and invokes the real
dispatcher handlers `get_market_channels`, `sell_direct`, `settle_florist_demand`
and `get_observation`.

Short-form season probe (30 days, fresh bunch lot each day, dispatcher sales):

```sh
bun run prompt_results/agent-sales-readiness-v2/59-florist-direct-bunch-farmer/probes/probe-florist-season.seed1.ts 1 30
```

Observed: 30/30 sales `OK`, standing 50 → 52 → … → 100, revenue `2,340,400 c`,
labour `180,000 c`, cash `+1,212,889 c`.
