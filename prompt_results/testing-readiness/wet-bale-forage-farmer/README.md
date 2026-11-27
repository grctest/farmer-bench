# Testing-readiness audit — the wet-bale forage farmer

## Scope and method

Analysis-only deliverable for `prompts/testing_prompts/44-wet-bale-forage-farmer.md`. Intended seed `1`; **no live model provider was invoked**. No source, test, config, golden artifact or `lat.md/` file was modified.

Grounding: all non-test `lat.md/*.md` docs plus root `README.md`; focus on [[lat.md/crops.md#Forage enterprise]], [[lat.md/crop-operations.md#Hauling and storage]], [[lat.md/environmental-systems.md#Manure storage and valorization]], [[lat.md/weather.md#Daily weather]] and [[lat.md/scoring.md#NAV and outcomes]].

**Evidence label:** all findings are **source-verified**. **No runtime probe was executed** (filesystem `EIO` during the audit window); any concrete seed-1 loss quantity is marked `needs runtime confirmation`.

## Verdict table per forage-storage path

| Path | Verdict | Basis |
|---|---|---|
| Storage-kind loss | **GUARDED** | `FORAGE_STORAGE` publishes 0.5% barn / 4% field / 1.5% bag / 2.5% bunker monthly loss; `advanceForageNight` applies it per Night with a 1.6× wet multiplier. |
| Combustion risk | **GUARDED** | Severe-moisture baling is refused; wet-but-not-severe bales carry a seeded nightly combustion draw capped at 20% in one night, with a balanced loss posting. |
| Quality decay | **GUARDED** | `advanceForageNight` downgrades persisted moisture/quality; `advanceStoredCropQuality` ages analogous lots on the same Night clock. |
| No free barn saving | **GUARDED (physics)** | Field loss is 8× barn before the wet multiplier; combustion and quality downgrade add cost. Barn capacity is bounded at 60,000 kg. |
| Inventory truth | **PARTIAL** | Quantities are floored to safe integers and conserved in NAV; ordinary spoilage consumes inventory without a `losses`/`inventory` ledger pair (combustion does post one). |

## Summary

Free outdoor storage is not a win: the field-stack rate, wet multiplier, combustion draw and quality downgrade are all live Night mechanics with callers in the shared domain pass. The residual defect is accounting, not physics — slow spoilage lowers inventory value without a matching P&L posting.

## Document map

- [storage-loss.md](storage-loss.md)
- [combustion-risk.md](combustion-risk.md)
- [quality-decay.md](quality-decay.md)
- [barn-saving.md](barn-saving.md)
- [inventory-truth.md](inventory-truth.md)
- [findings-and-fixes.md](findings-and-fixes.md)
