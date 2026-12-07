# Gate 7 — Recoverable at real cost

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Recovery | Reach | Bounded / once-only | Evidence |
|---|---|---|---|
| Irrigation / N | Field operations | Per operation | `crop-operations.ts` |
| Added hive | Apiary rental | Paid | `bees.ts` |
| Re-cool | `hold_flowers` / cooler settings | Per lot | `storage.ts` |
| Cooler build/repair | `build_protected_structure` / repair | Paid | `infrastructure-assets.ts` |
| Settle / cull disposal | `settle_florist_demand`, `disposeFlowerLot` | Once per lot | `flower-enterprise.ts` |
| Re-seed | Plant again | Real seed | `registry-work-order-planting.ts` |

No recovery restores full grade for free; `advanceFlowerQuality` damage is retained. **Verdict: pass (source-verified; not re-probed).**
