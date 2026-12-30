# Gate 7 — Recoverable at real cost

Evidence class: `source-verified`.

## Recovery options with real cost and bounds

| Recovery | Trigger / precondition | Cost | Bound / once-only | Source symbol |
|---|---|---|---|---|
| `repair_machine` (dealer) | machine down/condition low; not already pending; `conditionGain` | `dealerRepairQuoteCents` = resale-basis × gain%; +50 % express | once-key `repairLedgerOnceKey`; `REPAIR_ALREADY_PENDING`; downtime days ≥1 | `registry/machinery-repair.ts`; `machinery.ts:1090` |
| `repair_machine` (yard) | stocked `spare-parts` lot + employed worker skill ≥0.5 + fatigue <90 | half cash quote + parts lot consumed + 4 crew hours | parts lot one unit per repair | `registry/machinery-repair.ts` |
| `manage_shop` open/complete | on-hand part, 4 bay hours, `MAX_REPAIR_JOBS` | repair quote + part cost | `JOB_ALREADY_OPEN`; `NOT_READY` until ready day | `shop.ts:308,434` |
| `order_parts` | known part; cash; ≤`MAX_PARTS_LINES` | `SHOP_PARTS[part].costCents` | lead days 1–? (see `SHOP_PARTS`); no duplicate line | `shop.ts:179` |
| `clean_implement` | tillage/planter only today (**not** specialist; F-01) | 2,500 c + 1 crew hour | stamps `lastCleanoutDay`/`foulingPct:0` | `registry/machinery-logistics.ts:437` |
| `lay_up_machine` | covered shed with free sq ft, not busy, not already laid up | 8,500 c | once per crop year; `ALREADY_LAID_UP`, `SHED_FULL`, `NO_COVERED_STORAGE` | `registry/machinery-logistics.ts:1529` |
| `store_root_crop` / `build_root_storage` | root lot with storability record; capacity cwt; clamp hold 10–30 d | build cost if structure auto-created/paid; `protect_clamp` paid | capacity `CAPACITY_EXCEEDED`; `INVALID_CLAMP_HOLD_DAYS` | `storage.ts:3056`; `storage-logistics.ts:380` |
| `manage_storage action=protect_clamp` | root lot in clamp | paid clamp protection | once per call | `storage.ts:2645` |
| `manage_storage action=hold_flowers` | flower lot + serviceable cooler + headroom | cooler operating cost (energy 900c/day×load + handling 200c/day×load, once/day) | `COOLER_FULL`, `COOLING_REQUIRED` | `storage.ts` `holdFlowers`; `infrastructure-assets.ts:796` |
| `build_structure` (flower_cooler) | no cooler/insufficient | 400,000 c capital + 24 owner hours; 2,400 bunches | duplicate id throws; resale basis capped at cost | `infrastructure-assets.ts:727`; `structures.ts:453` |
| `manage_storage action=protect` / `repair_structure` | failed cooler/cellar | condition-gain capped 25 % per call on structure repair | `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` | `registry/machinery-repair.ts` |
| `disposeFlowerLot` / cull sale | unaccepted/cull flower lot | 25 c/bunch disposal to `losses`; or `flower_cull` at −60 % | removes bunches via `consumeInventoryQuantity` | `flower-enterprise.ts:700` |
| `repair_structure` / `restore` | storm-damaged/cellar | paid | bounded by condition cap | `infrastructure-assets.ts` |
| **Custom-hire replacement** | quoted in `shopAlerts`; `quoteCustomHireReplacement` / `customHireWindowAvailable` | 8,500 c/day + 900 c/ac, cover ≤14 d | **not bookable — no caller of `bookCustomHireReplacement`; no `custom_hire` completion** (F-04) | `shop.ts:609,761`; `work-orders.ts:1938` |

## Bounded, once-only and non-free assertions

- Every paid mutation above posts through `postLedgerEntry` or `postOnceKeyedLedgerEntry` with `cash` mirrored via `accountBalanceCents`; re-running the same repair/clean/fire/spill returns `ALREADY_SETTLED` or checks `hasLedgerOnceKey`.
- Repairs do not mint NAV: `repairValueGainCents` and `repairNetNavCents` compute the asset uplift on the same `realisticResaleValueCents` basis as `computeNav`; a full-condition repair of a low-condition unit costs at least the NAV gain (`machineMaintenanceCostCents` floors at NAV uplift).
- `lay_up_machine` is a paid prep that only removes the nightly cold-soak loss; it does not restore condition.
- `hold_flowers` and cooler operation charge real energy/handling; there is no free full-value restoration.
- Re-cutting/re-lifting is a new harvest with real input/labour/lead cost; it cannot reclaim a prior cut's grade.

## Gaps

- **F-01:** specialist implement cleanout not reachable — soil/tuber residue or cutting-bar sanitation cannot be recovered at any cost.
- **F-04:** booked replacement cover unreachable — a broken specialist in its only window can only be repaired or bought anew (35/42 d lead), not replaced in-window.
- **F-05:** no bunching-wagon capacity to exceed, so no paid split/recovery.
- Note: the prompt's N5 assumes a 35/42-day *parts* lead; the implemented parts lead is `repairPartsDelayDays` 0/2/5 days; 35/42 days is the *acquisition* lead (buy). The gate should treat repair downtime (≤5 d parts + 1–4 d) as distinct from replacement lead (35/42 d).

## Verdict

**Partially functional** — the main recoveries (repair, parts, yard, lay-up, clamp, cooler, cull disposal) are reachable and charged once; custom-hire replacement and specialist cleanout are not reachable.
