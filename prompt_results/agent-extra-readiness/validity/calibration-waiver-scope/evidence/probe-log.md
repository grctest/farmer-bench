# Raw probe output — Node 26 (calibration waiver scope)

Probe script: `/tmp/opencode/fb-probe-calibration.mjs` (outside the workspace). It imports the real exported symbols from `src/farmbench/validity/calibration.ts` and `src/farmbench/engine/calibration-registry.ts`; constructed review objects are in-memory copies, no repository constant was mutated.

```
review.scope {"bandId":"corn-gdd-to-maturity","sourceId":"corn-gdd-to-maturity-c-days","sourceVersion":"packet-v1","min":1400,"max":1450,"expiresOn":"2027-12-31","asOf":"2026-11-14"}
baseline.accepts {"review":"accept","gate":"documented"}
probe.wrongSourceVersion {"review":"accept","gate":"documented"}
probe.wrongSourceId {"review":"accept","gate":"documented"}
probe.expired {"review":null,"gate":"blocked"}
probe.outOfRange {"review":null,"gate":"blocked"}
probe.bandEval "documented"
probe.evidenceWaived [{"id":"corn-gdd-to-maturity","withinBand":false,"waived":true,"decision":"accept"}]
registry.blockedReport {"publishable":false,"status":"blocked","blockers":["estimate-source","low-confidence","out-of-band"]}
registry.gateNoOverride false
registry.gateWithOverride {"ok":true,"status":"provisional-accepted"}
```

Interpretation: the first block is this audit (04) — wrong `sourceVersion`/`sourceId` are accepted; expiry and range are enforced. The last three lines belong to the sibling audit (05) and show that `calibrationReleaseGate` can be overridden to `ok:true` even for a blocked report.
