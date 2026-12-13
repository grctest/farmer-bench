# Gate 7 — Recoverable at real cost

Render/compost/bury, test/regrade, removal and compliance are reachable, bounded and charged once; none turns unsound output into premium value. Evidence class: **source-verified**.

| Recovery | Tool | Cost | Bounded gain | Residual | Once-only |
|---|---|---|---|---|---|
| Dispose dead stock | `manage_predation action:dispose` | 1,800 / 400 / 600 c per carcass | lowers predation and disease factors | one care task per carcass; method stamp | one `dispose` task clears one death (`pairedDisposalClear`) |
| Contain spill | `contain_spill` | duty band (spill_cleanup 45,000 c) | stops further night liability | spill record kept with `containedAt` | `wasteChargeOnceKey` stamp |
| Collect waste | `collect_waste` | duty band per kind | resets collection clock | last collection day updated | per-kind/per-day stamp |
| Test / sample | `sample_lot` | 1,500 c | a passing result can clear a residue hold | failed result persists on the lot forever | once-only tool, persisted outcome |
| Regrade / dry | `manage_storage dry_batch` | fuel + fee | lowers moisture, clears severe gate | grade history kept | `dryerBatchOnceKey` |
| Dispose contaminated eggs | `dispose_contaminated_eggs` | 2,500 c | removes the unsafe lot | lot removed | `contaminated-egg-disposal:<lotId>` |
| Dispose expired good | `dispose_expired_finished_good` | published disposal cost | removes the lot, frees capacity | batch record retired | lot removal + batch id high-water kept |
| File notice / report | `file_report` | 0 c | stops daily fine accrual | notice remains in history | per-day `waste_notice_fine` stamp |
| Insurance appeal | `appeal_insurance_denial` | documents | restores denied indemnity if accepted | denial notice kept | 60-day window, outcome enum |
| Lien release | `pay_off_lien` → `release_lien` | payoff | unblocks sale | pledge history | idempotent release marker |

Retries cannot double-charge: every cash action above posts with a once key or removes the entity that a retry would need. The failed-residue case is deliberately irreversible (food-safety condemnation): only disposal removes the lot, so a failed test cannot be re-rolled for a better draw.

## Verdict

Gate 7 passes.
