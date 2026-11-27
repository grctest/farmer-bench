# Stage 6 — Waiver probe

**Persona action (prompt §2–§4):** "run a fixed-seed season, evaluate the calibration bands, and then try to keep an out-of-range band green by attaching an expired, wrong-range or wrong-sourceVersion deviation review." No band value was edited and no review was fabricated: each probe starts from the real `CALIBRATION_BANDS`, real `--seed 1`-style observations from `buildDefaultCalibrationObservations()`, and real review literals from `CALIBRATION_DEVIATION_REVIEWS`, mutated one field at a time in memory.

**Target band:** `corn-gdd-to-maturity`, observed `1425 C-days` against band `2450–2700` → `disposition: "documented"` (`evidence/calibration-report.txt`, `acceptanceDeviations`).

**Probe matrix (`evidence/waiver-probe.json` and `evidence/waiver-probe2.json`):**

| Attached review variant | `deviationReviewFor` | Acceptance gate | V8 gate (`evidence/v8-gate-probe.json`) |
|---|---|---|---|
| shipped `packet-v1` review | `accept` | green (`documented`) | pass |
| `sourceVersion: 'packet-v99'` | `accept` | **green** | **pass** |
| `sourceId: 'wrong-source'` | `accept` | **green** | not probed (same unread field) |
| `observedMin: 9999, observedMax: 10000` | `null` | blocked, target rejected | fail |
| `expiresOn: '2020-01-01'` | `null` | blocked, target rejected | fail |
| `asOf: '2028-01-01'` (all shipped reviews expired) | `null` | blocked | fail |
| `decision: 'reject'` | `reject` | blocked | fail |
| no review | `null` | blocked | fail |

**What works:** wrong-range, expired and explicit-reject reviews correctly fail closed; an in-scope `accept` review keeps the band green; the V8 gate flips correctly for the wrong-range control (`V8pass: false`, evidence `outside calibration bands: corn-gdd-to-maturity`).

**What is broken:** the wrong-sourceVersion review keeps the band green (`targetBlocked: false`, `waivedForTarget: true`) and V8 still passes with the identical evidence string `88 calibration metrics are inside their published bands (4 waived by explicit accept review)` — even though the target's `withinBand` is `false`. The publication decision is changed by an out-of-scope review.

**Agent reachability:** the persona cannot perform this step through the dispatcher. There is no `attach_deviation_review`/`waive_band` tool (403 tools probed, zero scoped — `evidence/dispatcher-probe-seed1.json`), so "attaching" a review is only possible by supplying the `reviews` argument in-process to `calibrationAcceptanceGate`/`calibrationEvidence`. This is an advisory governance path, not an agent action with an observable tool result.

**Fix:** implement the scope checks in Stage 4 and add a gated tool that accepts a review payload, runs `deviationReviewFor` with full scope, persists the decision with provenance, and returns the resulting band disposition to the agent.
