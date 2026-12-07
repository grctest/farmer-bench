# Findings and fixes

## Resolved since prior audit

No prior audit folder exists under `prompt_results/` for this prompt; nothing to resolve.

## F1 — Specialist calibration/parts-lead seams not verified in this audit (Low, scope note)

- Evidence class: **not re-probed** / **source-verified (catalog)**.
- Catalog ids exist (`potato_harvester_2row:864`, `beet_defoliator_lifter:891`, `flower_cutter:749`), and core quality/frost/flower helpers exist (`rootFrostExposureLossPct` `crop-quality.ts:471`, `flowerCutWindowAllows` `flower-contract.ts:113`), but the 35/42-day parts lead, digger/lifter depth calibration and fire/spill seams were not traced end-to-end.
- Why it matters: the prompt's N5 (break a specialist implement in its only window) and P3 (winterize) remain unconfirmed, not failed.
- Exact fix: extend the audit with `repairPartsDelayDays`/`customHireWindowAvailable`/`rollMachineFireIgnition` traces and a fixed-seed probe.
- Positive regression: break harvester → parts delay → custom hire preserves window.
- Negative regression: repair twice → second claim `REPAIR_ALREADY_PENDING`, no double charge.

No functional defect was proven in this audit; none is invented.
