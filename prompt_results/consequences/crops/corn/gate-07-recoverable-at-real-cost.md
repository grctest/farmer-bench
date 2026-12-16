# Gate 7 — Recoverable at real cost (corn)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Replant: `replantTriggered`/`replantEconomics` (`src/farmbench/engine/timing-curves.ts`) gate a paid second planting; a failed stand is the only case where a plant order may replace an existing stand (`src/farmbench/tools/registry-work-order-planting.ts:793`). Seed and field-work are charged again; the failed stand's history is not erased.
- Spray: `spray_field` with label checks (`src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`) is the paid corrective action; it reduces pressure but does not erase `infectionPressure` already accrued.
- Drying/aeration: `dry_batch`/aeration paths rewrite the lot's moisture copy and restart the aging clock (`src/farmbench/engine/drying.ts#dryGrainLot`), with fuel/fee posted behind `dryerBatchOnceKey` so a replay cannot double-charge.
- Disposal: refused lots use the shared disposal fallback priced in `settledLotPriceCents`; no free full-value restoration exists.
- Bin entry gate `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`) binds to `authorizeStorageEntry` (`src/farmbench/engine/infrastructure-assets.ts:2137`) for personnel safety.

Evidence: source-verified.
