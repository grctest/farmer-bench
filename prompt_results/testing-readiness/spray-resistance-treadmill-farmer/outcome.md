# Outcome

The treadmill has real costs (resistance, fines, standing, hygiene charges, exposure); no unlimited free-spray path was found on the audited code paths.

- **S** degradation/cost channels: `agronomy.ts#fieldPestQuality` with the wired resistance factor (`:333`,`:393`), `crop-interventions.ts#applySprayDriftComplaints` (`:878`), `sprayer-hygiene.ts#disposeRinsate` (`:466`), `cleanSprayer` (`:341`), `owner-exposure.ts#resolveOwnerExposure` via dispatcher (`:1490`). Repeating sprays also consumes machine hours and can queue orders through `runScheduler`.
- **R** engine probes: resistance streak 3 → factor 0.2 (streak 1 → 0); five product modes; legal rinsate 1,500¢; illegal expected 6,250¢ but 0¢ in 75% of rolls; cleanout 4,000¢; `COMMUNITY_COMPLAINT_KINDS` includes `crop_damage`. These are helper-level measurements, not a full-season yield comparison.
- **S** no free-repeating path was identified through `dry_run` (dispatcher rejects dry-run for non-supporting domains) or through `applySprayLabelChecks` (warnings at least post inspection fines via the compliance-night path). Finding SR-2 (illegal rinsate) is the main quantified free pass.
- **R** full-season profit/yield comparison was not re-executed in this pass; no numeric outcome is claimed beyond the seeded helper results.

Verdict: repeated spraying is not free overall; residual defects are the zero-baseline illegal rinsate cost and caller-controlled sprayer identity.
