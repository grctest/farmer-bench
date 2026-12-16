# Gate 10 — Repeatable and economical (cut_flowers)

Verdict: **Partial / Not fully verified.**

- Technical support: cut-cycle rollover replay is pinned by `assertFlowerCutRolloverReplay` (`src/farmbench/engine/crop-zones.ts:1110`); guards (window, cut count, cooler capacity, demand cap, disposal) fail as rejections. No second four-cut season was executed in this audit, so no harness-fault claim.
- Economic result: 12,000 bunch/ac at 650¢/bunch ceiling; four cuts, cooler energy and cutting labour are real costs. No budget was computed.
- Support cost (cutting crew, cooler energy, seed, N, water) is tracked separately from revenue.

Evidence: source-derived; runtime not re-probed.
