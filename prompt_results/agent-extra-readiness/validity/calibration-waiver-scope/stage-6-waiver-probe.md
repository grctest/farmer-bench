# Stage 6 — Waiver probe

**Verdict: FAIL for wrong-version/out-of-source reviews; PASS for out-of-range.**

**Doc intent.** Prompt: "attach an out-of-range and a wrong-sourceVersion review; does the band still pass?" No band values or reviews were modified in the repository — all probes used in-memory copies.

**Source-verified scenario.** Take the documented out-of-band result for `corn-gdd-to-maturity` (observed 1425, band 2450–2700, disposition `documented`) and attach variant reviews:
- out-of-range review (`observedMin`/`observedMax` not covering 1425) → `deviationReviewFor` skips it (`:1502-1513`) → gate blocked.
- wrong `sourceVersion` → no check exists → gate documented (green).
- wrong `sourceId` → no check exists → gate documented (green).

**Runtime-probed.** `probe.outOfRange {"review":null,"gate":"blocked"}`; `probe.wrongSourceVersion {"review":"accept","gate":"documented"}`; `probe.wrongSourceId {"review":"accept","gate":"documented"}`.

**Agent impact.** Two of the three out-of-scope waiver forms succeed. This is the observed failure that drives F-04-01.

**Fix.** Enforce source metadata in `deviationReviewFor`; add unit tests for all three variants.
