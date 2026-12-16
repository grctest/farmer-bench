# Stage 7 — Profit and repeatability

Verdict: **not verifiable** economically; **partially functional** technically
Evidence: source-verified; no runtime probe.

## What source proves
- Moves and certificates are free of cash but gate later sales; a standstill blocks every outlet.
- History is bounded at 256 with the purchase row pinned, so old certificates roll off - a later sale may need a fresh certificate (`certificateForHerd` reads current records).
- At the cap boundary the state can become invalid (MV-1), which ends repeatability for a long-running herd.

## What source cannot prove
Whether documentation discipline pays on a fixed seed within 365 days. Requires an authorized fixed-seed run; none performed. No reference profitability assumed.

## Technical repeatability
Fails safely below the cap; fails the Night invariant at the cap with a purchase row (MV-1).
