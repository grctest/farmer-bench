# Stage 5 — Spoilage

Design intent: a cold-chain break must reduce saleable volume and money.

Current source: `tankDumpShare` (`engine/dairy-operations.ts:317`) is called at `registry-livestock-sales.ts:995`; `dumpShare >= 1` rejects the sale with `COOLER_FAILURE` (`:996-1002`), otherwise revenue is scaled by `(1 - dumpShare)` (`:1003-1004`). `milkSpoilageShare` (`:397`) is called at `:1021-1024` and scales revenue again (`:1025`). Nightly full dumps post a real ledger loss through `dumpedMilkLossCents` (`:691-718`; `livestock-tick.ts:569`, `labor.ts:1737`).

Verdict: **works.** Spoilage is a real cash deduction. Residual F18-04 (Low): three paths (`tankDumpShare`, `milkSpoilageShare`, `dumpedMilkLossCents`) should emit named receipt lines. [source-verified]
