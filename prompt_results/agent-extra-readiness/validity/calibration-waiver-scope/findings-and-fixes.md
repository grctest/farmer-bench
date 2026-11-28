# Findings and fixes — calibration-waiver-scope farmer

Three open findings. The suspected expired/out-of-range/wrong-sourceVersion waiver seam is FIXED and removed.

## F-04-01 (MEDIUM) — Calibration band/waiver state is not visible to an in-season agent

**Claim under audit:** Prompt stage 1 requires the agent to see bands, ranges and deviation-review rules.

**Live-caller chain / source:** `CALIBRATION_BANDS` (`calibration.ts:309`) and `CALIBRATION_DEVIATION_REVIEWS` (`:1410`) have only one live caller chain: `scripts/calibration-report.ts#buildCalibrationRelease` (`:1093,1104`); no dispatcher tool or `buildObservation` field projects them.

**Evidence:** [source-verified] repo-wide grep of `src/farmbench/tools` and `engine/observe.ts`; caller chain above.

**Agent impact:** An agent cannot know a band is out of range or waived until an operator runs a script.

**Exact fix:** Add a read-only `get_calibration_status` tool projecting band ids/ranges, dispositions and active review scopes.

## F-04-02 (LOW) — Expiry is pinned to `CALIBRATION_REVIEW_AS_OF`, not the run date

**Claim under audit:** Prompt stage 5 requires an expired review to stop keeping a band green.

**Live-caller chain / source:** `calibrationAcceptanceGate` defaults `asOf = CALIBRATION_REVIEW_AS_OF = "2026-11-14"` (`calibration.ts:1336,1485`); `deviationReviewFor` rejects only `expiresOn < asOf` (`:1523`). The single live caller (`calibration-report.ts:1101`) supplies no explicit `asOf`.

**Evidence:** [source-verified] exact default chain; [runtime-probed] expiry rejection works when a later `asOf` is supplied.

**Agent impact:** A review expiring after 2026-11-14 but before the run date would still be honoured.

**Exact fix:** Derive `asOf` from the run/artifact date at the call site and document the deterministic-date policy.

## F-04-03 (LOW) — Current calibration report is blocked and not consumed by release

**Claim under audit:** Prompt stage 8 requires observable evidence that waivers respect scope.

**Live-caller chain / source:** `bun run calibration:report -- --report-only` → `blocked` with 560 blockers, 2 missing bands, 2 rejected deviations; `RELEASE_COMMANDS` (`release.ts:94-119`) and `bun run check` (`package.json:15`) do not include `calibration:report`.

**Evidence:** [runtime-probed] calibration report probe. [source-verified] release/package scripts.

**Agent impact:** The fail-closed verdict exists but does not reach any publication or agent-facing surface.

**Exact fix:** Add a V8 evidence producer and a release step (or gate) for the calibration verdict.


## Now-fixed items (removed from the open finding count)

- **F-04-R1 — Expired/out-of-range/wrong-sourceVersion reviews accepted — FIXED:** `deviationReviewFor` (`calibration.ts:1496-1529`) checks band id, source id, sourceVersion, observedMin/Max and `expiresOn`. [runtime-probed] all three rejection cases returned `null`; sourceId/sourceVersion checks landed in `d65e9624` (2026-11-28).
- **F-04-R2 — Unreviewed deviation auto-passes — RESOLVED:** `calibrationAcceptanceGate` (`calibration.ts:1354-1362`) requires `deviationReviewFor(...).decision === "accept"`; otherwise the band is a blocker. [runtime-probed] `status:"blocked"` with no observations.
