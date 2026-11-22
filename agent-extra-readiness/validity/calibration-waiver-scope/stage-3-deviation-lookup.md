# Stage 3 — Deviation lookup

**Contract (`lat.md/validity.md:25`):** fail-closed deviation waivers are "scoped and expire through `CALIBRATION_DEVIATION_REVIEWS` and `deviationReviewFor`." The docstring at `calibration.ts:1434–1440` says a waiver is "same band, observation inside the signed-off range, and not past its expiry."

**Live caller chain:** `deviationReviewFor` (`src/farmbench/validity/calibration.ts:1441`) has exactly three internal callers and no external caller:

- `calibrationAcceptanceGate` (1295) calls it at 1321 for each `documented` band.
- `calibrationEvidence` (1476) calls it at 1493 (waived flag), 1515 (accepted ids) and 1522 (rejected ids).
- No tool in `src/farmbench/tools/**` calls it; the dispatcher cannot perform a deviation lookup.

**Probe (`evidence/waiver-probe.json`):** for target `corn-gdd-to-maturity` (observed 1425, disposition `documented`), the shipped review is found (`reviewFound: "accept"`); with an empty review array `reviewFound: null` and the gate returns `blocked` with the target listed as `unreviewed out-of-band deviation`. For `wrong-range` and `expired` variants `reviewFound: null`.

**What works:** the lookup matches on `bandId` (`calibration.ts:1448`), enforces `observedMin`/`observedMax` against the observed value (`1449–1460`), enforces `expiresOn` (`1461–1463`), returns `null` when nothing covers the deviation (`1465`), and first-match resolution is deterministic over the fixed review array (`1372–1428`).

**What is broken / missing:**

- The lookup is internal to release reporting; the agent cannot call it through the tool surface (see Stage 1 probe: 403 tools, zero scoped).
- `scripts/calibration-report.ts:1102` performs a *second*, independent lookup with `CALIBRATION_DEVIATION_REVIEWS.find(candidate => candidate.bandId === bandId)` to decorate blocker text. It bypasses `deviationReviewFor` entirely. It is currently fed only by `evidence.rejected` (already scope-checked), but it is a duplicate seam that would silently mislabel waivers if the input source ever changed.
- Precedence is unspecified: if two reviews share a `bandId`, the first array element wins even when a later one is `reject`; there is no "reject overrides accept" rule.

**Fix:** route `calibration-report.ts:1102` through `deviationReviewFor`; define deterministic scope precedence (any in-scope `reject` blocks); expose `get_deviation_reviews` and a `preview_waiver_scope` tool on the public registry so the agent can perform the lookup through the dispatcher.
