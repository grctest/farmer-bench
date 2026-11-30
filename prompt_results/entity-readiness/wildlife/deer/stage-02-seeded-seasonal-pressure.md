# Stage 2 — Seeded seasonal pressure

**Verdict: partially functional — prompt formula stale (WLD-deer-02)** (source-verified). `wildlifePressure:216-222` draws `uniform(seed,'wildlife',day,phase,index)` × `max(0,1−|day−210|/150)`, rounded to 2 dp, with 0 for non-host crops and no 0.25 baseline (comment at `:218-219`). Reproducible for a fixed seed and absent out of season. Gates Executed/Effective/Observable PASS; documentation PARTIAL. **Trace:** seed+day+field → `wildlife` RNG stream → triangular band → pressure → noisy scout read. **Evidence class:** `source-verified`; prompt premise `historical`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-deer-02`. No runtime provider or full suite was run.
