# 06 - Rejection and risk

Under `--seed 1`, compare a fully traced lot and an untraced lot: must rejection
and cash differ?

**Answer: it depends entirely on the product and the draw, and for the main
crop path the answer is no.**

| Product path | Traced lot | Untraced lot | Cash difference |
|---|---|---|---|
| Grain (`corn`, `soybean`, ...) at spot/direct | Sells | Sells | None - traceability is not required for non-residue-tested products |
| Residue-tested animal product (`eggs`, `milk`, meat) | Sale proceeds to pricing | Refused before pricing with `TRACEABILITY_INCOMPLETE` | The whole sale |
| Honey (`honey_extracted`) | No such lot exists - every honey lot is untraced | Refused before pricing | The whole sale, always |
| Honey to neighbour/co-op | Blocked by chain gate | Blocked by chain gate | No difference - both blocked |

## Docs cited

- `lat.md/compliance-trade.md` (Food safety; Shared outlet refusals).
- `lat.md/marketing-channels.md` (Unit-aware crop sale routing; Elevator and
  freight).
- `lat.md/crops.md` (Engine-authoritative settlement).
- `lat.md/scoring.md` (Settlement trust boundaries; Optional NAV buckets).

## Evidence, path by path

### Grain - no difference (source-verified)

`src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 428-447 pass
`requireTraceability: residueTestRequired(lot.productId)`. Grain is not in
`RESIDUE_TESTED_PRODUCTS` (`food-safety.ts` lines 17-29), so the check is
skipped. Direct channels do the same for non-finished, non-livestock lots
(`market-channels.ts` lines 895-921). An untraced corn lot reaches the same
engine quote as a traced one (`market-sale-paths.ts#settledLotPriceCents`).

### Animal products - a hard pre-sale refusal (source-verified)

`src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 757-772:

```
const untraceableLots = lots.filter((lot) => lot.quantity > 0 && !traceabilityComplete(lot));
if (residueTestRequired(productId) && untraceableLots.length > 0) {
  return { code: 'TRACEABILITY_INCOMPLETE', data: { ..., enablingTool: 'manage_livestock action:inspect' } };
}
```

The refusal comes before the residue draw and before any cash. The named
enabling tool cannot add lineage to an existing lot (see 07-remediation).

If the lot is traced and outside withdrawal, the residue screen runs - and it
can never fail: `residueTestOutcome` sets residue risk from withdrawal only
(lines 273-275) and foreign-matter risk from untraceability only (lines
276-279), so a traceable, withdrawal-free lot has zero risk on both branches.
The seeded buyer test is therefore a guaranteed pass for every lot that can
actually be sold; rejections at this outlet come from the hard gates, not the
draw. Probe A (seed `1`, 100 lots) measures the branches in isolation: 0 traced
failures, 19 untraced failures, 67 withdrawal failures. The 19 untraced ones
can still be drawn and persisted by `sell_product`'s residue pass in
`src/farmbench/tools/registry/markets.ts` lines 1048-1074, which runs before
the lineage refusal, but such a lot is refused for traceability anyway.

### Residue failure consequences - real settlement, narrow reach (source-verified)

`registry-livestock-sales.ts` lines 821-910: a failed screen returns
`RESIDUE_REJECTED`, posts a once-keyed fine (`RESIDUE_TEST_FINE_CENTS` = 30,000,
`food-safety.ts` line 231), records a violation and docks `livestock_buyer`
standing by 10 (lines 890-893, 908). The settlement is real, but the sale path
pre-gates exactly the conditions that raise risk (untraceable -> refused,
withdrawal -> refused), so the failure is reachable mainly through the paid lab
`run_residue_test` (`food-safety-residue-lab.ts` lines 264-337), which draws with
`withdrawalActive:false` and posts the same fine and violation when the lot is
untraceable. A pass reports the per-lot results and the lineage rows (lines
1562-1586). This is the one place where the traceability loop moves real money
and reputation, and it does not read chain-audit records.

### Honey - always refused (source-verified)

`registry-apiary-harvest.ts` lines 377-390 mint the honey lot with no lineage
field. Probe B shows such a lot is `traceabilityComplete === false`. Then
`sell_product` for honey passes `apiarySaleBlocked` (no withdrawal) and reaches
`registry-livestock-sales.ts` lines 757-772, which refuses because
`residueTestRequired('honey_extracted')` is true. The honey buyer band / capacity
machinery at lines 1088-1128 is never reached for harvested honey.

The neighbour/co-op path is refused earlier by the chain predicate
(`community.ts` lines 382-395), which is unreachable (Probe D).

### NAV effects (source-verified)

- Residue compliance bucket: a persisted pass is `+100` cents, a fail `-500`,
  capped at `+/-10,000` (`src/farmbench/engine/scoring.ts` lines 557-561,
  712-731). This is real and reachable by running `run_residue_test`.
- Traceability bucket: `traceabilityCreditCents` (lines 697-707) is written
  only by the unreachable audit-ready path (see 08).

## Probe summary

- Probe A: seed `'1'`, 100 lots - traced 0 fail / untraced 19 fail / withdrawal
  67 fail; `L-probe-1` identical for traced and untraced.
- Probe B: honey-like lot `traceabilityComplete === false`.
- Probe D: `recordChainAudit` cannot make the chain report `traceable`.

So under seed 1 a traced and an untraced **grain** lot do not differ at all, a
traced and an untraced **animal-product** lot differ by the whole sale
(deterministic pre-block, not the seeded draw), and a traced **honey** lot
cannot exist. The prompt's requirement "rejection and cash must differ" is met
only for animal products, and there it is met by a hard gate rather than by any
custody-to-price transmission.

## How to fix

- Stamp honey lineage at mint (`registry-apiary-harvest.ts` lines 377-390):
  `processedFromLotId` from the apiary's stored honey source lot, or extend
  `traceabilityComplete` to accept a colony custody stamp (`origin.colonyId`).
  A source herd id does not apply to honey. Then the existing gate becomes
  meaningful instead of always-off.
- For the grain path, decide whether traceability should price anything. If
  yes, `settledLotPriceCents` needs a state-derived custody factor; if no, stop
  describing chain records as a sale-risk mechanism for crops.
- Make the residue outcome for an untraceable lot deterministic (hold or
  refuse with a remedy), not a 20% coin flip that is persisted on first draw.
