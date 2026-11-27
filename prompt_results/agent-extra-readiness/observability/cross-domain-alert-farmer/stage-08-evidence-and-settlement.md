# Stage 8 — Evidence and settlement

**Claim under test:** does a fixed-seed year produce observable evidence that alert ordering and uniqueness hold?

**Source-verified + runtime-probed.** With `seed:'1'`, the canonical opening produced 16 alerts (16 unique ids). Injecting late-domain critical zone/pen alerts produced a merged list where both high-severity alerts outranked the warn-level withdrawal alert — direct evidence that severity order holds for late activators. Cause chains were preserved into the observation messages.

**What remains unproven.** No uniqueness mechanism exists in source, so a full-year transcript could still show duplicates after two feeds emit the same id; the day-1 probe does not rule this out. No 365-day `farmbench run --seed 1` was executed (bun unavailable), so no full-season claim is made. Settlement of any alert through a tool was not probed.

**Verdict:** ordering PASS (source + probe); uniqueness FAIL (unimplemented); late-domain actionability FAIL. Findings F1–F3.
