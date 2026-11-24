# Stage 6 — Sale interplay (v4)

**Intended behavior (lat.md).** Certificates and standstills should block and release processing and auction sales consistently (`lat.md/livestock-systems.md`, `lat.md/compliance-trade.md`).

**Works now.** Quarantine blocks are live on `send_to_processing` and `sell_product`, withdrawal checks return hard codes, and the arrival standstill blocks `auction`/`processor_delivery`/`sell`. The indemnity exploit is closed: `depopulationPlan` uses the published `DEPOPULATION_INDEMNITY_RATE = 0.5` (`src/farmbench/engine/livestock-reportable.ts:43,201`) and requires an active reportable standstill (seed-1 probe: `VALIDATION_ERROR` without one).

**Broken / missing.** The certificate is not a sale gate (MVC-1; probe: `cull_livestock` OK after a certificate-only move), and `cull_livestock`/`send_to_processing` bypass arrival (MVC-2). So a documented mover can be undercut on every exit path. An unreported high-path-AI move still evades its own standstill with only a notice (MVC-8).

**Exact fixes.** Add `certificateForHerd` and the authoritative sale gate to all five exits; block or deterministically fine `unreported` evasions.
