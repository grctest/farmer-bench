# Gate 7 — Recoverable at real cost

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Recovery | Reach | Bounded / once-only | Evidence |
|---|---|---|---|
| Re-seed | Plant again (cost real seed) | One stand per field at a time | `registry-work-order-planting.ts` |
| Re-cut / bale | `manage_forage` continue curing | One cut per crop-year guard | `forage.ts#forageFieldCutThisYear` |
| Re-condition bales | Aeration via storage actions | Charged | `storage.ts` |
| Divert / terminate-and-rotate | `terminate_intercrop` / `COVER_TERMINATION_CROP_IDS` | Once | `registry-work-orders.ts:197` |
| Clamp/root storage | `store_root_crop` / `protect_clamp` | Once | `storage.ts:150` |

Recovery costs are real; no path restores lost forage quality for free.
**Verdict: pass (source-verified; not re-probed).**
