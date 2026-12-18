# Stage 6 — Skip probe

Omit the artifact one path consumes and see whether the other path still publishes.

The probe is done statically (no season run). There are two artifacts in play:

| Path | Artifact | Consumer |
| --- | --- | --- |
| Band acceptance | `dist/calibration-evidence.json` (`--evidence-out`) | `validity:gates --collect --calibration-evidence` → V8 |
| Claim registry | **none** — only the process exit code | `scripts/release.ts#RELEASE_COMMANDS` step ordering |

## Probe 1 — omit the band artifact

`scripts/validity-gates.ts#runCollection` without `--calibration-evidence` passes no
`calibration` into `collectAutomatedValidityEvidence` (line 670), so `evidence.v8` is
absent. `validity/gates.ts#evaluateValidityGates` maps an absent V8 section to
`missing()` (lines 554-558), which fails.

**Result: fails closed.** The registry path cannot publish on its own through
`validity:gates`.

## Probe 2 — omit the registry artifact

There is no registry artifact to omit. The only carrier is the exit code of
`scripts/calibration-report.ts#runCalibrationReport`:

```
const reportOnly = argv.includes('--report-only');
if (!reportOnly && !release.ok) { console.error(release.reason); return 1; }
return 0;                                     // lines 1442-1446
```

`--report-only` returns 0 even when the registry gate and the band gate are both
blocked, and the `--evidence-out` file is written *before* this check
(lines 1387-1407). A caller can therefore get a band artifact from a blocked tree and
feed it to V8. No live caller passes `--report-only` today (`package.json` and
`scripts/release.ts` do not; only tests do), so this is a latent bypass rather than a
live one.

**Result: exit 0 with a blocked artifact under `--report-only`.**

## Probe 3 — supply a stale or hand-made artifact

`validity/evidence.ts#parseCalibrationEvidence` accepts any JSON with a `metrics`
array of `{ id: string, withinBand: boolean, waived?: true }`. It does not check
provenance, freshness, an `asOf`, or the artifact's own `acceptanceGate`. V8 then:

- requires exactly one metric per `CALIBRATION_BANDS` id,
- blocks registered blocker ids,
- passes any out-of-band metric with `waived: true` (gates.ts:1033-1041).

So an artifact captured before a review expired, or one with `withinBand` flipped to
true, is accepted; V8 recomputes nothing from engine state. The `acceptanceGate`
object in the same file is ignored by the parser.

**Result: the band path publishes on stale/tampered evidence; the recomputed
acceptance gate would block.** This is H-1.

## Probe 4 — weaken the registry gate

`buildCalibrationRelease(['--accept-provisional'])` makes `calibrationReleaseGate`
return ok for low-confidence-only blockers (land-auctions test lines 329-334) but
does not touch `calibrationAcceptanceGate`. The combined `ok` stays false while any
band is blocked (calibration-report test lines 58-74).

**Result: the band path still holds the combined release. Works.**

## Findings

- **H-1 (High)** Stale/tampered band artifact can pass V8 while acceptance would
  block.
- **M-2 (Medium)** `--report-only` suppresses the registry gate's exit code while
  still producing the evidence artifact.

## What works

- A missing band artifact fails V8 closed.
- `--accept-provisional` cannot weaken the band gate or the combined release.

## Probe substitute (live-caller chain)

```
validity-gates.ts#runCollection
  → (no --calibration-evidence) → no v8 → evaluateValidityGates → V8 missing() → fail

calibration-report.ts#runCalibrationReport --report-only --evidence-out <path>
  → writes v8 metrics (1387-1407) → returns 0 (1442-1446)
  → validity-gates.ts --collect --calibration-evidence <path> → V8 evaluates stale metrics
```
