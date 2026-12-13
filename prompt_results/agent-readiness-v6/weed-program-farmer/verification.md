# Verification - weed program

## Fixed setup

- Seed: 42 (recorded; no run executed)
- Ruleset: `realism_v1` (sole ruleset)
- Opening scenario: default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty)
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

| Query | Result |
| --- | --- |
| `read soil.ts:1249-1345` | `advanceWeedSeedbank`, `projectWeedSeedbank`, `decayHerbicideCarryover` with day scaling |
| `read agronomy.ts:1420-1500` | Night caller of both dynamics with `days: 1/AGRONOMY_TICKS_PER_DAY`, `controlled: false` |
| `grep createAgronomySystem src/` | registered `systems.ts:187` |
| `read agronomy.ts:520-815` | `fieldMoaResistance`, weed charge computation, structured tag dedupe |
| `read agronomy-charges.ts:26-107` | one balanced weed posting plus burst repairs |
| `read agronomy.ts:2120-2200` | Night charge settlement and tag write |
| `grep projectWeedSeedbank` | caller `observe-alerts.ts:2288` (labelled advisory) |
| `read crop-operations.ts:1160-1215, 1770-1820` | chemical and mechanical completion seedbank effects |
| `read application-constraints.ts:911-966, 1079-1091, 1598-1637, 1805-1826` | tool decision, mechanical math, memo helper, economics, resistance |
| `read tillage-policy.ts:98-168` | policy conflict, fuel, stratification, settlement |
| `grep tillagePolicySettlement/tillageSystemForbids/rotation*` | live callers in agronomy, work orders, contractor, co-op, crop-zones, field-history, crop-quality |
| `grep withWeedOrderTags/ledgerRecordsWeedOrder` | tag writer `agronomy.ts:2176`, reader `:786` |
| `grep weedChargeMemo/ledgerRecordsWeedCharge` | definitions only |

## What was not verified

- Registry/schema/dispatcher parity for `spray_field`, `start_work_order operation=weed`, `set_tillage_system`, `plant_field`.
- The exact magnitude of weed-tool labour/fuel/wear charges beyond the per-acre ladder constants.
- Whether the Night charge path can double-post when two weed orders complete in one Night with one posting (the posting carries both order tags, so the skip is expected to hold).
- Any 365-day run or treatment-arm comparison.

## Environment limitations

- None encountered (no mount EIO on any path read).

## Evidence summary

- 0 Critical, 0 High, 0 Medium, 3 Low (WEED-01..WEED-03).
- M-41-1: not reproducible at current source.
- Overall verdict: **Partially functional** (technically the persona loop is wired; the verdict is not "Fully functional" because no runtime path was probed and Low model/helper drift remains).
- Economic result: **not verifiable** without an authorized fixed-seed run.
