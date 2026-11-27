# Stage 3 — Dump decisions

**Question:** are dump notices real, and do forced dumps actually remove saleable milk?

**Design intent:** `lat.md/livestock.md:69,71` describes `tankDumpNotice` as the agent-visible failed-chain flag and the graded warm-tank gate.

**Source-verified mechanics:**
- `src/farmbench/engine/dairy-operations.ts:317-330` — `tankDumpShare(t)`: 0 at ≤4 °C, 1 at ≥9 °C, linear between.
- `src/farmbench/engine/dairy-operations.ts:375-394` — `tankDumpNotice` returns `COOLER_FAILURE` when the event is active, `WARM_TANK` only when `dumpShare > 0`, and `null` when neither; requires `isDairy && night && productUnits > 0`.
- `src/farmbench/engine/livestock-tick.ts:549-566` — the live tick calls `tankDumpNotice` with the real `dumpShare` and pushes a `NOTICE-WARM/COOLER-...` entry.
- `src/farmbench/engine/livestock-tick.ts:568-581` — at full dump, `dumpedMilkLossCents` posts a real ledger debit.
- `src/farmbench/engine/livestock-tick-helpers.ts:516,520-539` — `productUnitsPerHead` returns 0 at full dump and scales daily milk by `(1 - tankDumpShareValue)` otherwise: saleable milk is genuinely destroyed, not just flagged.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:995-1004` — at sale, `dumpShare >= 1` returns `COOLER_FAILURE` with no sale; a partial dump scales `revenueCents` by `(1 - dumpShare)`.

**Broken / missing (HIGH):** `src/farmbench/engine/observe-alerts.ts:1311-1321` calls `tankDumpNotice` with a hard-coded `dumpShare: 0`. Because of the `!coolerFailure && dumpShare <= 0` guard at `dairy-operations.ts:385`, a warm tank *without* the cooler-failure event produces `null` — so the high-severity `finance` alert never fires, even though the outer condition `(tankTempC > 3 || coolerFailure)` is true. The nightly `get_notices` path still reports WARM_TANK from the live tick, so the information exists but the observation alert layer silently drops it.

**Fix:** in `observe-alerts.ts:1311-1317`, pass `dumpShare: tankDumpShare(herd.tankTempC ?? 3)` and replace the duplicated conditional with `if (dump !== null)`.
