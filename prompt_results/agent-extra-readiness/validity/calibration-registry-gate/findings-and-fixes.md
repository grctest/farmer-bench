# Findings and fixes - calibration registry gate

All findings are **source-verified** static traces with live-caller chains. No runtime probe was run.

Summary: 0 Critical, 1 High, 3 Medium, 2 Low.

## High

### CR-01 - The publication gate can approve while the registry gate blocks

- **Where:** `src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate` (`:226-262`) <- `scripts/calibration-report.ts:1289-1292` (only live caller) ; `src/farmbench/validity/gates.ts#evaluateCalibration` (`:906-927`) <- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`:62-80`) <- `src/farmbench/cli.ts:273-307`.
- **Why:** the registry verdict is ANDed into the calibration script's `ok` (`calibration-report.ts:1351-1361`) but the publication path consumes only V8 band metrics (`withinBand`, `waived`) and never the registry result; `calibrationBlockers` is surfaced but not consulted in `allowed` (`publish-gate.ts:95,118-121`). A hand-written `farmbench validity` evidence file with all bands waived/in-band publishes even when `calibrationReleaseGate` would return `blocked`.
- **Fix:** add the combined calibration verdict (`registryGate.ok && acceptanceGate.ok`) to `ValidityEvidence.v8` and require it in `evaluateCalibration`; or make it part of `allowed`.
- **Positive regression scenario:** evidence carrying a failing registry gate is refused.
- **Negative regression scenario:** evidence from a fully green calibration report publishes.

## Medium

### CR-02 - Two unrelated band definitions with no reconciliation

- **Where:** `src/farmbench/engine/calibration-registry.ts#CalibrationBand` (`:7-13`) vs `src/farmbench/validity/calibration.ts#CalibrationBand` (`:243-257`); claim band parsed at `scripts/calibration-report.ts:366`; acceptance bands at `src/farmbench/validity/calibration.ts:397-1230`.
- **Why:** a claim's band (from catalog provenance) need not be the acceptance band for the same source, and claim ids (file paths) are not joined to band ids. The same constant can be green in one path and red in the other with no row saying so.
- **Fix:** key both sides by source-register `constantId` and reconcile claim bands to `CALIBRATION_BANDS`; fail on a claim whose band disagrees with the registered band.
- **Positive regression scenario:** a claim with a wider band than the registered band fails.
- **Negative regression scenario:** matching bands pass.

### CR-03 - Registry metadata gaps are counted but never block

- **Where:** `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` (`:194-204` counts missing edition/url/range/test/reviewer; `:205-214` never reads the counts).
- **Why:** a claim missing every provenance field still reaches `verified`/`provisional`. The metric cannot change a decision.
- **Fix:** turn metadata gaps into blockers (or delete them from the report).
- **Positive regression scenario:** a claim without a test id blocks.
- **Negative regression scenario:** complete claims pass.

### CR-04 - `--report-only` plus `--evidence-out` emits V8 evidence from a blocked report with exit 0

- **Where:** `scripts/calibration-report.ts:1387-1408` (writes evidence before the exit check) and `:1442-1448` (`--report-only` forces 0).
- **Why:** the registry and band gates can both be blocked, yet the artifact is written and the command claims success; a later validity run can consume it.
- **Fix:** write `--evidence-out` only when `release.ok`, or include `ok` and reject it on parse; disallow `--report-only` with `--evidence-out`.
- **Positive regression scenario:** a blocked run leaves no evidence file.
- **Negative regression scenario:** a green run writes it.

## Low

### CR-05 - `provisional` is auto-publishable; explicit acceptance only applies to low-confidence blocks

- **Where:** `src/farmbench/engine/calibration-registry.ts:214` (`publishable` includes `provisional`) and `:231-239` (`ok` returned before `acceptProvisional` is consulted).
- **Why:** the doc comment says a provisional report needs explicit operator acceptance, but a medium-confidence-only report passes without it; the `acceptProvisional` option only matters when the report is already blocked by low confidence.
- **Fix:** require `acceptProvisional` for `provisional`, or rename the status to avoid implying a pending review.
- **Positive regression scenario:** a provisional report without acceptance returns ok false.
- **Negative regression scenario:** `acceptProvisional` returns `provisional-accepted`.

### CR-06 - Calibration registry is not exposed through the public API or CLI

- **Where:** `src/farmbench/public/ops-validity.ts:17-27` (blocker helpers only); `src/farmbench/cli.ts:20-67` (no calibration command).
- **Why:** an agent cannot discover or invoke either release path through the tool surface; only `bun run calibration:report` exists.
- **Fix:** export a read-only status accessor and add `farmbench calibration report`.
- **Positive regression scenario:** the CLI command resolves.
- **Negative regression scenario:** script output is unchanged.
