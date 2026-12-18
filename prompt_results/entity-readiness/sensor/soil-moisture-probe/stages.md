# Stage index: soil-moisture probe (historical compact view)

This compact file is retained from the prior audit and is now an index. The authoritative, source-verified per-stage traces live in the five documents below (one per section-3 stage). All statements there are **source-verified**; no runtime probe was performed.

- [Stage 1 — Catalog identity and acquisition](stage-1-catalog-identity-acquisition.md) — **Pass**
- [Stage 2 — Install and binding](stage-2-install-binding.md) — **Pass with Low note (F-04)**
- [Stage 3 — Honest error band](stage-3-honest-error-band.md) — **Partial (F-01 High, F-02 Medium)**
- [Stage 4 — Decision reach](stage-4-decision-reach.md) — **Pass**
- [Stage 5 — Settlement and recurrence](stage-5-settlement-recurrence.md) — **Pass with Low note (F-05)**

Overall verdict: **Partially functional** — see [README.md](README.md).

## Prior-claim disposition (source-verified)

- Prior `F-01` (drift affects only the moisture-advice path) remains **open** — re-reported as F-02.
- Prior `F-02` (residual kind→catalog mapping not one-to-one) remains **open but Low and conservative** — re-reported as F-05; `soil_probe` maps correctly.
- Prior claims that SMP-01/SMP-02/SMP-03 were resolved are confirmed against current source (see findings-and-fixes.md, "Resolved since prior audit").
- New High finding F-01 (free exact moisture) was not in the prior report.
