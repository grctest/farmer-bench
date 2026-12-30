# 07 — Settlement diff: cash, NAV and lot outcome (seed-1 A/B)

**Question.** Does the changed decision land in cash, NAV or a different lot, yielding measurable ROI rather than net cost?

**Stage verdict: the decision lands in cash and NAV as a cost; the yield benefit cannot be measured in the short window, and the year-scale committed seed-1 artifact harvests no crop lot at all.**

## Short-window A/B (seed 1, day 100 → day 124)

From `probes/probe-11-short-window-ab-baseline.seed1.out` and `probes/probe-11-short-window-ab-paid.seed1.out` (`result` block):

| Metric | Baseline | Paid | Delta (paid − baseline) |
|---|---|---|---|
| opening cash | 10,000,000 | 10,000,000 | 0 |
| cash at day 124 | 8,652,867 | 8,478,148 | **−174,719** |
| opening NAV | 22,191,700 | 22,191,700 | 0 |
| NAV at day 124 | 20,927,051 | 20,666,245 | **−260,806** |
| crop stage | `vegetative` | `vegetative` | — |
| work orders | plant complete | plant complete + **spray complete** | +1 spray |
| sensors / subscriptions / strip trials | 0 / 0 / 0 | 1 / 1 / 1 | +1 / +1 / +1 |
| scouting history | null | 1 weed read with `treatment.treat: true` | +1 |

- The paid arm's extra spend is visible: sensor 24,000 + subscription 42,000
  + strip trial 8,200 + PPE 6,500 = 80,700¢, plus the consumed herbicide
  (48 L at 1,661¢/L = 79,728¢) and fuel/operation cost. The cash delta
  (−174,719¢) and NAV delta (−260,806¢) are consistent with that.
- The **decision** is real (`WO-002 spray complete`) but is priced as a cost at
  day 124; the yield/quality benefit only settles at harvest through
  `pestSettlementEconomics` / `scoutingEfficacyFactor`, which is months away.
- Both arms share the same crop stage and crop lot outcome in this window
  (planting only), so there is no lot-choice difference.

## Year-scale evidence (committed seed-1 reference artifact)

`docs/reference/scripted-year-baseline.json` is the repository's committed
seed-1 `scripted_farm_year` result:

```
seed 1: outcome completed, openingNavCents 35,110,638,
        terminalNavCents 12,064,668, profitCents -23,045,970,
        harvestedCropLots 0
```

The year-scale seed-1 baseline harvests **zero** crop lots — the scripted
driver's own `currentField.cropStand?.stage === 'mature'` check never sees a
stand because the default field is zoned (finding H1). This is consistent with
the zoned-field bypass observed in `probe-10`, and means there is no settled
crop lot on which a paid-information ROI could be measured for seed 1 without
first fixing the field/zone stand lookup.

## ROI reading

- **Paid information as a pure cost (default zoned seaon):** on the default
  field the scouting treatment is never produced, so the paid bundle changes no
  decision; the short-window cash/NAV delta is pure cost.
- **Paid information as a decision input (whole-field path):** the scouting
  read does flip the spray gate from `ENABLING_TOOL_REQUIRED` to a completed
  spray work order. Whether the eventual yield benefit exceeds the 74,200¢
  scouting+subscription+trial cost (plus the 79,728¢ chemical) cannot be
  settled inside the short window or the committed seed-1 reference (0 lots).
- The **free `scout_field` walk** would satisfy the same gate on the
  whole-field path at zero cash (`probe-07`), so the *paid* ROI is dominated
  even when the decision chain works.
