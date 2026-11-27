# Stage 8 — Evidence and settlement

**Verdict: FAIL.** The only evidence of waiver scope is the review object itself, and the bindable fields (`sourceId`, `sourceVersion`, as-of date) are either unchecked or hardcoded; no fixed-seed season probe was run here.

**Doc intent.** Prompt: "does a fixed-seed 365-day year produce observable evidence that waivers respect scope, or is the review advisory?"

**Source-verified.** `buildCalibrationRelease` (`scripts/calibration-report.ts:1065-1169`) emits `acceptanceResults`, `acceptanceGate`, `deviationReviews` and `evidence` (`:1050-1062,1151-1168`), but `deviationReviews` are the raw constants — no per-run binding. `calibrationEvidence` (`calibration.ts:1529-1579`) records only `id`, `withinBand`, `waived`, `decision` — no source version or as-of date. The as-of default is a hardcoded `2026-11-14` (`:1485`) and the release report never overrides it (`:1101-1105`). `RELEASE_COMMANDS` (`scripts/release.ts:30-55`) does not include `calibration:report`, so the release workflow does not even run this evidence path.

**Runtime-probed.** Wrong-sourceVersion and wrong-sourceId reviews yielded `waived:true` V8 metrics (stage 7); no `--seed 1` season was executed (bun absent).

**Agent impact.** The review is effectively advisory with respect to scope: it can keep a band green without matching the measured source.

**Fix.** Add scope fields to V8 evidence, thread the release date, and add `calibration:report` to release gating.
