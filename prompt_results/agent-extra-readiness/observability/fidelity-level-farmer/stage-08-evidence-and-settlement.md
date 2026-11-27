# Stage 8 — Evidence and settlement

**Claim under test:** does a fixed-seed year produce observable evidence that perturbation is view-only?

**Source-verified + runtime-probed.** With `seed:'1'`: `full` returned the raw observation identity; `noisy` changed `soilWaterMm 140 → 148.57` while leaving ids/counts intact; `delayed` cleared postings/events but retained an injected current-day transcript entry; `missing` dropped one of two fields while `fieldCount` stayed at 2. No state object was passed to any transform, so settlement inputs are unchanged by construction. The mechanic is live (not cosmetic) in the view, but two view-integrity bugs are directly observed.

**Limits.** No 365-day `farmbench run --seed 1` and no dispatcher/provider round were executed (bun unavailable). No claim is made about how a real model would react to the misreported counts.

**Verdict:** view-only PASS; view integrity PARTIAL. Findings F1–F4.
