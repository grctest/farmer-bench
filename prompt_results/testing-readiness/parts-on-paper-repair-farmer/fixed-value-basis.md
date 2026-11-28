# Fixed value basis

**Docs:** `lat.md/machinery-labor.md#Machinery wear`, `lat.md/scoring.md#NAV and outcomes`. **Source:** `engine/machinery.ts#assetFullConditionValueCents:385`, `engine/machinery.ts#fullConditionValueCents:395`, `engine/machinery.ts#repairQuoteCents:855`, `engine/shop.ts:269-272`. Evidence `S`,`R`.

## Intended behaviour

The repair quote must anchor to a stable full-condition basis so a low book value cannot compound NAV.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Low-condition machine | `openRepairJob` prices with `repairQuoteCents(fullConditionValueCents(machine), gain, express)` (`shop.ts:269-272`) `S` | guarded |
| Basis helper | `assetFullConditionValueCents` uses the stamped `fullConditionValueCents`/`fullResaleValueCents`, never live condition (`machinery.ts:385-395`) `S` | guarded |
| Runtime probe | Stamped basis 100,000c at 20% condition → `fullConditionValueCents = 100,000`; `repairQuoteCents(100000,20,false) = 20,000` `R` | guarded |
| Dealer quote | `dealerRepairQuoteCents` deliberately uses `resaleValueAtCondition` with the same published maths (`machinery.ts:868-879`) — **F-3 (Low, documentation)** | note |

## Verdict

**HELD** — the former High NAV-compounding finding is fixed; one Low documentation finding F-3 remains.
