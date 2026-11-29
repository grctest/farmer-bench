# Stage 2 — Seeded seasonal pressure

**Verdict: partially functional — prompt formula stale (WLD-crow-02)** (source-verified). `wildlifePressure:216-222` = `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−200|/100) × 100)/100`, zero for non-host crops, no 0.25 baseline. Reproducible for a fixed seed and absent out of season. Gates Executed/Effective/Observable PASS; documentation PARTIAL. **Trace:** seed+day+field → wildlife stream → triangular band → noisy scout read. **Evidence class:** `source-verified`; prompt premise `historical`.
