# Stage 8 — Evidence and settlement

**Claim under test:** does a fixed-seed 365-day year produce observable evidence that freshness is distinguishable?

**Source-verified + runtime-probed.** With `seed:'1'` and synthetic imagery orders, the observation cleanly distinguished fresh (`daysToExpiry +12`, no alert), soon-to-expire (`+2`, medium alert naming `order_imagery`) and stale (`−1`…`−5`, low "is stale" alert naming `order_imagery`). `imageryFresh` agreed with the alert timing under the inclusive `infoNotExpired` boundary. The freshness / enabling-tool mechanics are therefore live and observable.

**Limits.** No 365-day `farmbench run --seed 1` was executed (bun unavailable); no imagery tool round, sensor purchase or prescription settlement was performed; no installed-sensor effect was measured (none exist at opening). Findings F1 (sensor disconnect) and F2/F3 are source-derived, with F2/F3 partially illustrated by probe values.

**Verdict:** freshness PASS; sensor-noise coupling FAIL. Findings F1–F3.
