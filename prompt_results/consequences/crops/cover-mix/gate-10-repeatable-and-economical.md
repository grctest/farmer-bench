# Gate 10 — Repeatable and economical (cover mix)

Verdict: **Partial** (source-verified; no run executed).

Repeatability:

- A second season works: after termination the seam can be re-planted (`intercropping.ts:176-181`) and a whole-field cover can be planted again; the `(cover_mix, yearIndex)` watermark is per year, so a new year posts a new service credit.
- Guard paths fail safely: `PRECONDITION_FAILED` for an unterminated seam, a below-floor graze, an unmet rest interval or a herd with no head; `INSUFFICIENT_FUNDS`; `RECORD_CAP_EXCEEDED` at 8 grazing records; `UNSELLABLE_CROP` at lot mint. None mutate state on failure (the handlers return the original `state`).

Economy (source-derived, not a run):

- Seed 4,600¢/ac + grazing labour vs 5,000¢/ac service credit (whole-field path only) + N credit + follower `×1.02`/−0.05. On the intercrop path the service credit is absent, so the seed cost is not offset by the headline credit.
- Support cost (termination labour, grazing) is separate from the ecological value; no harness fault was found in the traced paths, but no terminal-state run was executed to confirm.

Exact source symbols: `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `applyCoverTermination`.
Evidence class: source-verified.
