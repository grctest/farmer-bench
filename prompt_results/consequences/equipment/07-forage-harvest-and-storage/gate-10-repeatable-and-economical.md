# Gate 10 — Repeatable and economical

Verdict: **Not verifiable**.

No run was executed, so second-season termination, harness fault-freedom and economic viability are unproven. Source shows the forage seam is state-driven and deterministic (`uniform(seed,'forage.spoilage'|'forage.combustion',...)`, `src/farmbench/engine/forage.ts:705-742`), which supports repeatability but does not prove it. Guard paths return coded failures (`baled.ok === false` → blocked notice, `:1291-1323`) rather than unsafe state.

Support cost is separated from economic viability in the design (`FORAGE_TEST_COST_CENTS`, repair quotes, storage loss), but no realized numbers were produced.
