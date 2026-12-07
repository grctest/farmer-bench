# Stage 7 — Profit

Goal: reconcile parts, service, repair, fuel, labour, downtime, avoided breakdown loss,
resale basis, cash and NAV across preventive, reactive and no-maintenance controls;
report `standard` and `realism_v1` differences separately.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | all cost and value tools in stages 2-6 |
| Reachable | Pass | cash gates on parts/repairs |
| Executed | Pass (source) | costs post to `repairs`/`cash` |
| Effective | Partial | free bay-hours upgrade distorts the cost side (MSH-01) |
| Observable | Pass | `shopAlerts`, `maintenanceDue`, quotes |
| Settled/durable | Pass (source) | NAV from `scoreFarmRun` over resale basis |
| Repeatable | Not verified | no fixed-seed 365-day probe authorized |
| Economical | **Not established** | no preventive/reactive control run |

## Trace

- **Cost side:** parts (`SHOP_PARTS`), repair quotes, service costs, fuel, replacement
  cover (`8,500c/day`, 14-day cap, `900c/acre`).
- **Benefit side:** avoided breakdown downtime; `machineWorkRateFactor` = 0 when grounded.
- **Resale/NAV:** stable full-condition basis; condition applied once.
- **Rulesets:** `standard` exposes only the reserve proxy for deferred upkeep; `realism_v1`
  adds odometer/deferred-upkeep behaviour (`lat.md/machinery-labor.md#Acquisition and auctions`).
  Both are reported separately and neither is probe-verified here.
- **Source symbols:** `quoteRepairReplacementCover`, `maintenanceDue`,
  `scoreFarmRun`.
- **Evidence class:** source-verified mechanics; economics **not re-probed**.

## Assessment

- **Technical support:** partially functional.
- **Economic viability:** not verifiable from source; a preventive-vs-reactive fixed-seed
  comparison is required.
