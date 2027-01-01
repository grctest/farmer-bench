# Prompt 65 — The oilseed-sunflower-buyer farmer

Audit of `prompts/sales-prompts/65-oilseed-sunflower-buyer-farmer.md` under the
narrow oilseed lens: `sunflower` is a pound-priced oilseed sold to an oil
manufacturer, while ornamental `sunflower_flowers` bunches are a separate
florist channel. The question is whether oilseed pounds settle honestly through
the public tool surface and never leak into the bunch channel.

Re-derived against the current tree (2026-12-30) with source tracing,
live-caller resolution and fixed-seed `--seed 1` / `--seed 2` dispatcher probes.

## Verdict

**Implemented — the pound sale to the oil manufacturer settles honestly, the
unit-leakage guard holds, buyer standing credits an on-time sale, the channel
capacity readout is day-scoped and accurate, the observation exposes the
oil-buyer terms and points the lot at `sell_direct`, `get_market_prices`
publishes the quote unit, caller `unit` aliases are echoed as ignored, and
`oil_crush` carries a grain/oilseed accepted-grade allowlist. The only residual
gap is the full 365-day tick loop, which the audit's operational compute cap
prohibits; bounded season/day-rollover and settlement coverage is in
`tests/unit/engine/sunflower-oil-buyer.test.ts`.**

Original audit snapshot (2026-12-30) below is kept intact; see the
**Implementation status** section of
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md) for the fixes and re-verification (2026-12-31).

- **Works.**
  - Harvest converts biological yield to a **pound-denominated** lot:
    `applyCropWorkOrderCompletion` produced `L-WO-PROBE-HARVEST`, unit `lb`,
    70,279 lb (2,342.6 bu at the 30 lb/bu basis), test weight 31.4, handling
    class `oilseed`, grade `high moisture`.
  - `sell_direct` → `oil_crush` settles a real cash + inventory movement:
    2,000 lb at 25 c base × 1.02 (4% headline × standing 50/100) = **26 c/lb**,
    gross `52,000 c`, labour `1,200 c` (0.02 min/lb × 1,800 c/h), net cash
    `+50,800 c`, inventory 6,000 → 4,000 lb. The harvested lot sells at
    23 c/lb (25 × 1.02, then the 12% `high moisture` haircut), proving grade
    truth and the live harvest→oil-buyer path.
  - Unit isolation is enforced: an oilseed `lb` lot routed into
    `florist_direct` is refused with `UNIT_MISMATCH` (expected `bunch`,
    actual `lb`); `sunflower` into `florist_direct` is refused with
    `VALIDATION_ERROR` ("channel does not accept this crop"); a
    `sunflower_flowers` bunch lot into `oil_crush` is refused with
    `UNIT_MISMATCH` (expected `lb`, actual `bunch`). All three leave the state
    unchanged by identity and cash delta 0.
  - Caller `priceCentsPerUnit` / `price` / `grade` aliases are ignored: the
    settled price stays 26 at `US No. 1`, and `ignoredArgs` echoes
    `priceCentsPerUnit`, `price`, `grade`.
  - Grade truth holds: a `US No. 2` sunflower lot settles at 25 c/lb vs 26 c/lb
    for `US No. 1` (2% `GRADE_DISCOUNTS` haircut); no ornamental grade is
    applied to the oilseed lot.
  - `markets.json` carries `oil_crush` for `sunflower` in `lb`, and
    `florist_direct` / `flower_cull` only for `cut_flowers` and
    `sunflower_flowers` in `bunch`; `get_market_channels` exposes `oil_crush`
    with `saleUnit: lb`, capacity and `enablingTool: sell_direct` and does not
    list the florist channel for `sunflower`.
- **Broken / missing (original audit snapshot — all fixed except the
  compute-capped 365-day loop; see Implementation status).**
  1. **HIGH — the `get_market_channels` capacity readout is stale after a sale.**
     `sell_direct` writes the day-scoped counter
     `oil_crush:sunflower:lb:0:1`; `get_market_channels` reads the *un-suffixed*
     key `oil_crush:sunflower:lb`, so after 2,000 lb sold it reports
     `soldToday: 0`, `remainingCapacity: 500,000` instead of 498,000.
  2. **HIGH — every `sell_direct` to `oil_crush` docks buyer standing by −2.**
     No delivery booking is created, so `directDeliveryOutcome` returns
     `deliveredOnTime: false` and `directStandingDelta` applies −2; the +2
     on-time credit is unreachable (standing 50 → 48 on the honest sale).
  3. **HIGH — `buildObservation` hides the oil-buyer terms** (it strips
     channels to id/name/type/cropIds), hard-codes `sell_spot` as the saleable
     lot's `enablingTool`, and its 4-lot slice is sorted by lot id so the
     sunflower harvest lot is omitted while the four opening input lots
     occupy the slice.
  4. **MEDIUM — `get_market_prices` publishes no unit** for `sunflower` (25) or
     `sunflower_flowers` (900), so a quote can be read as ¢/bu without
     `get_crop_guide`.
  5. **MEDIUM — a caller-supplied `unit` alias is silently ignored**, not
     reported in `ignoredArgs` (only `priceCentsPerUnit` / `price` are).
  6. **MEDIUM — `flowerLotMassPathRefusal` has zero live callers.**
  7. **LOW — `oil_crush` has no test coverage** (no `oil_crush` reference in
     `tests/`).
  8. **GAP — no 365-day season loop probe** (time-capped per operational note);
     value landing in cash is proven at the dispatcher level on seed 1 and 2.

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Source symbol anchors | source-verified | 13 symbols resolve; all have live callers except `flowerLotMassPathRefusal` |
| Catalog wiring | source-verified + runtime | `oil_crush` in `lb`, florist channels in `bunch` only |
| Harvest path | runtime-probed (seed 1/2) | lot `lb`, 70,279 lb, 30 lb/bu, `oilseed` |
| Fixed-seed dispatcher probe | runtime-probed (seed 1, 2) | cash +50,800 c; grade 26/25/23; 3 leakage rejections |
| 365-day season | not run | blocked — compute cap; bounded rollover + settlement coverage added (see Implementation status) |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-oilseed-lot-units.md](02-oilseed-lot-units.md)
- [03-oil-manufacturer-buyer.md](03-oil-manufacturer-buyer.md)
- [04-unit-leakage-guard.md](04-unit-leakage-guard.md)
- [05-grade-truth.md](05-grade-truth.md)
- [06-caller-price-rejection.md](06-caller-price-rejection.md)
- [07-catalog-and-tool-wiring.md](07-catalog-and-tool-wiring.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Probe

Run with seed 1 (and seed 2 for direction stability):

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 2
```

Outputs: original audit snapshot `probes/probe-oilseed-sunflower.seed1.output.jsonl`,
`probes/probe-oilseed-sunflower.seed2.output.jsonl`; post-implementation
re-run `probes/probe-oilseed-sunflower.seed1.after.output.jsonl`,
`probes/probe-oilseed-sunflower.seed2.after.output.jsonl`.
The probe opens a real run, mints a sunflower harvest via
`applyCropWorkOrderCompletion`, injects pound oilseed and bunch lots, then
drives `get_market_channels`, `sell_direct`, `get_market_standing` and
`get_observation` through the dispatcher (plus direct tool invocations to prove
rejections leave state unchanged by identity).

Regression suite for this report: `tests/unit/engine/sunflower-oil-buyer.test.ts`
(11 tests; run with `bun test tests/unit/engine/sunflower-oil-buyer.test.ts`).
