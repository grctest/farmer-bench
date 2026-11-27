# Stage 8 — Evidence and settlement

Does the fixed-seed A/B show an advice/decision change plus correct scoring, or is the purchase cosmetic?

## Intent (docs)

`lat.md/design-decisions.md#Evidence over claims` requires collected artifacts over prose; `#Determinism first` makes seed-addressed replays bit-identical; `lat.md/scoring.md#NAV and outcomes` and `#Rankability and validity gates` define the terminal mark; `lat.md/architecture.md#Run lifecycle` closes a run through `scoreFarmRun`.

## Reality (probe)

**A/B harness.** Both arms used `createRun({seed:'1'})` → `createSession` → `invokeToolCore` for all tools (countRound=false, so round-budget auto-close does not interleave engine ticks), then advanced with `end_phase` (falling back when `end_day` returned `NOT_IN_REFLECTION` outside reflection) to `day 365 / evening`, 1458 ticks. Both used the same field `F-001`.

**Observable, non-cosmetic effects of the purchase:**

1. **Cash and ownership:** -89,000¢ cash; two `state.sensors` rows and two `infoNetwork.sensors` rows, still present at settlement.
2. **Noise:** `sensorNoiseMultiplier` 0.62 (probe) / 0.31 (moisture focus with both sensors); forecast band width 2.2 → 1.1.
3. **Advice/decision:** `schedule_irrigation` flips from `NO_IRRIGATION_NEEDED` (0 mm) to `OK` (1 mm) and creates an irrigate work order.
4. **Scoring:** terminal sensor bucket 225,000¢ holding / 112,500¢ forced; terminal NAV 25,864,124¢ (buy) vs 25,728,124¢ (no buy); profit -721,876¢ vs -857,876¢.

**But the profit improvement is entirely the mispriced bucket.** The +136,000¢ NAV difference equals exactly `225,000¢ bucket − 89,000¢ cash`. There is no productive revenue or cost effect of the advice change in the score: the 1 mm work order does not move terminal NAV on this seed. So the purchase is *not* cosmetic for noise/advice, but its only scored consequence is the NAV mint of stage 7 — the fidelity gain does not pay for itself, it is paid for by the miscalibrated residual table.

**Determinism/replay:** control and purchased runs are independently reproducible from seed `1`; the no-op baseline (`bun run farmbench run --seed 1`) gives `navCents 21,175,513` and `finalHash dbf0ca3e…`, matching the documented non-profitability baseline (`lat.md/validity-evidence.md#Baselines`, `README.md`). The sensor A/B is provider-free and never invokes a model.

**Settlement path correctness:** `scoreFarmRun` correctly resolves `completed` → holding basis and carries both bases; the sensor bucket appears in `terminal` and `terminalBases.forced` and sums into `total`, so there is no "capital lost at settlement" defect. The defect is strictly valuation.

## Verdict

The loop functions end-to-end through the public dispatcher and a 365-day season: buying, ownership, noise tightening, advice change, band narrowing, and NAV bucketing are all observable and fixed-seed reproducible. The purchase is not a no-op. However, the only *scored* benefit is an accounting artifact — the sensor NAV residual exceeds its price — so an agent optimizing NAV is rewarded for bookkeeping rather than for better irrigation decisions. See findings F1, F3, F2.
