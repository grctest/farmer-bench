# Gate 10 — Repeatable and economical (corn_early)

Verdict: **Partial / Not fully verified.**

- Technical support: guards reviewed (replant guard, duplicate harvest guard, dryer once-key) fail as rejections, not throws; no second season was executed, so no harness-fault claim is made.
- Economic result: lower ceiling (195 vs 220 bu/ac) at the same 460¢/bu price, offset by −4% seed cost (`varieties.ts:39,50`) and earlier frost escape (emergent from 1,250 vs 1,425 GDD and earlier windows). The trade-off is coherent but the frost-escape advantage is not a distinct simulated mechanism and no budget was computed.
- Support cost is tracked separately in the ledger from enterprise revenue.

Evidence: source-derived; runtime not re-probed.
