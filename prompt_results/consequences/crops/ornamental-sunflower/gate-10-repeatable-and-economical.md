# Gate 10 — Repeatable and economical (sunflower_flowers)

Verdict: **Partial / Not fully verified.**

- Technical support: cut-cycle rollover replay is pinned (`assertFlowerCutRolloverReplay`, `src/farmbench/engine/crop-zones.ts:1110`); guards (window, cut count, cooler capacity, demand cap, disposal) fail as rejections. No second three-cut season was executed in this audit, so no harness-fault claim.
- Economic result: 5,400 bunch/ac at 900¢/bunch ceiling; hive, cooler and cutting labour are real costs. No budget was computed.
- Support cost is tracked separately from revenue.

Evidence: source-derived; runtime not re-probed.
