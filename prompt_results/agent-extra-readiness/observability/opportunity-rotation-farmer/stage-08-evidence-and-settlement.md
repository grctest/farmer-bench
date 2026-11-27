# Stage 8 — Evidence and settlement

**Claim under test:** does a fixed-seed year produce observable evidence that opportunities rotate, or is the mechanic cosmetic?

**Source-verified + runtime-probed.** With `seed:'1'` and the canonical opening, `visibleProfitOpportunities` produced a stable order and `Observation.opportunities` an 8-entry slice. Introducing a newly active domain in the *same* seeded state moved the `pond` lever from rank 40 to rank 6 and into the observed slice; `Observation.domains` gained `aquaculture`. This is concrete, reproducible evidence that rotation is live rather than cosmetic.

**Limit of evidence.** I did **not** run a 365-day `farmbench run --seed 1` (bun is unavailable in this environment), so the audit does not claim a full-pivot-season transcript or end-of-year settlement. The pivot was induced by a direct state mutation on day 1, which tests the relevance/rotation mechanism but not the natural mid-year activation path through tools.

**Verdict:** rotation mechanic PASS; full-season evidence NOT PROBED. Findings F1–F3.
