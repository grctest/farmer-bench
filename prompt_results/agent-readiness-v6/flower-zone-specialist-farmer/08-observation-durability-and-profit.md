# 96 Stage 8 — Observation, durability, and profit

| Gate | Evidence |
|---|---|
| Observation | `buildZoneAlerts` (`zone-observability.ts:544`) emits `FLOWER_CUT_STATUS` with `cutCount/flowerGrade/vaseLifeDaysRemaining` (`:622-642`, ZO-05 partial). **Unreachable for committed cut lots:** primary key `lot.zoneId` never persisted (ZO-A) and fallback `lotZoneIdFromId` (`:535-541`) takes text before the **last** `-`, yielding `Z-01-cut_flowers` for `…-cut_flowers-cut1` ≠ `Z-01`. Callers `realism/zone-observation.ts:37,63,119` therefore never surface a flower cut line for work-order-harvested zones. |
| NAV | `lotNavLines` zoneId always null for zone lots (`zone-observability.ts:267-282`, reads dropped field); `zoneGrowingLines` values stands per zone (`:155-179`). `detailedNavSync` → `computeDetailedNav` (`scoring.ts:1652-1667`) reconciles totals; per-zone flower revenue allocation is manual. |
| Durability | Flower stand invariants (`invariants.ts:1042-1075`); duplicate-lot sweep (`:1275-1278`); spoiled graded lots remain flagged in inventory (`postharvest.ts:712`) — feeds ZO-B. |
| Profit | Per-zone labour via shared scheduler/labour systems; revenue per lot value; no per-zone profit readout found. Technical ≠ economic (see README). |

**Stage verdict: Partial (technical); economic Not verifiable.** ZO-A is the blocking observable defect.
