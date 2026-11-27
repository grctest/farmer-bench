# Stage 8 — Evidence and settlement

**Claim under test:** does a fixed-seed 365-day year produce observable evidence of correct zone reads?

**Source-verified + runtime-probed.** With `seed:'1'`: standard opening produced zero zone alerts; a realism-style state produced three cause-chained alerts with correct severity mapping into `Observation.alerts`; a 60-row cursor walk returned all rows once in stable order over 6 pages; `pagingError(0,99)` returned `BATCH_TOO_LARGE`. These are direct observations of the zone-read mechanics — they are live, not cosmetic.

**Limits.** No 365-day `farmbench run --seed 1` was executed (bun unavailable); no real grid raster was paged through a registered tool; no dispatcher read or settlement round was performed; no byte-level standard-with/without-module comparison was made. Findings about those are explicitly labelled source-verified or unprobed.

**Verdict:** read mechanics PASS (source + probe); actionability FAIL. Findings F1–F2.
