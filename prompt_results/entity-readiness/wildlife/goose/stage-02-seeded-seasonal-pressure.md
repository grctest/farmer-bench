# Stage 2 — Seeded seasonal pressure

**Verdict: partially functional — prompt formula stale (WLD-goose-02)** (source-verified). `wildlifePressure:216-222` = `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−120|/90) × 100)/100`, zero for non-host crops, no 0.25 baseline. Reproducible for a fixed seed and absent out of season. Gates Executed/Effective/Observable PASS; documentation PARTIAL. **Trace:** seed+day+field → wildlife stream → triangular band → noisy scout read. **Evidence class:** `source-verified`; prompt premise `historical`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events-breadth.ts`, `events.ts`. Open finding(s) carried here: `WLD-goose-02`. No runtime provider or full suite was run.
