# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Docs:** [[scoring#Scoring and benchmark#NAV and outcomes]],
[[finance#Finance and capital#Ledger]],
[[validity-evidence#Validity evidence#Counterfactual lens harness]],
[[provenance-integrity#Provenance and integrity#Manifest and result sealing]].

## Where stone value lands (seed-1 probes)

| channel | evidence | result |
|---|---|---|
| Cash (whole-field harvest) | `applyCropWorkOrderCompletion`, potato stone 2 | −42,000c (25,000 rock + 17,000 seeded stone) |
| Cash (zoned harvest) | `applyZoneDECommit`, potato stone 3 | 0c |
| NAV | `environmentalQualityBreakdown` | −16,000c per stone class on F-001 (stone 0→3: 22,543,000 → 22,495,000) |
| Receivables | none — no stone path writes `receivables` | n/a |
| Buyer standing | none — stone dockage does not move standing | n/a |
| Machine condition/downtime | `applyHarvestDowntime` + `completeReadyRepairs` | `outOfService` 8 ticks on the whole-field path |

So stone is **not cosmetic**: it moves NAV unconditionally and cash/condition on
the whole-field path. But on the default zoned path only the NAV mark moves;
the root-crop harvest value and the rock bill do not.

## The 365-day evidence

- The committed scripted-year artifact `docs/reference/scripted-year-baseline.json`
  records seed 1 as opening NAV 35,110,638c → terminal 12,064,668c, profit
  −23,045,970c (`profitable: false`). It is a real fixed-seed 365-day year, but
  it is the scripted driver, not an AI agent, and it exercises the zoned harvest
  path, so its crop revenue carries no stone dockage or rock repair. It shows
  the horizon is runnable and scored; it does not show this lens paying.
- No committed stone-vs-clean year or mechanic scenario exists:
  `mechanicScenarios` has no stone entry.
- The persona lens named after this prompt is a herd-health proxy (Stage 7).

## The sales-decision evidence gap (F4)

`src/farmbench/engine/observe-views-slices.ts` bounds the whole sales projection
to `SALES_SLICE_CHAR_BUDGET = 900` (line 48), pruning in
`SALES_SLICE_PRUNE_ORDER` (lines 51–69). A seed-1 probe measured the unbounded
opening projection at 6,674 chars (`saleableLots` 2,976, `buyerStanding` 1,279,
`elevator` 1,214, `assetSales` 856, `buyerTerms` 275), so `boundSalesSlices`
deletes every key and returns `undefined` (lines 82–92). The live
`get_observation` probe confirms the observation has no `sales` key. Grade
outcomes, sale opportunities and buyer terms therefore do **not** surface to
the agent before a sale, despite each row carrying an `enablingTool`
(`observe-views.ts` line 1363; buyer terms at lines 2015–2034).

## Verdict

**PARTIAL.** NAV is real; cash and downtime are real only off the default path;
the observation that should let the agent decide before selling is dropped.

## Fix

- Repair F1 so the harvest-level cash effect lands in the normal year.
- Raise `SALES_SLICE_CHAR_BUDGET` to a value that fits the decision rows
  (roughly 8,000 chars still leaves room in the 12,000-char prompt), or prune
  per-row instead of per-slice so `saleableLots` always survives.
- Add a committed stone-vs-clean counterfactual (a lens or mechanic scenario)
  with the seed and both terminal hashes so the payoff is reviewable.
