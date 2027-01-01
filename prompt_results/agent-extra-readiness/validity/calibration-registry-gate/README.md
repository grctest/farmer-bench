# Prompt: The calibration-registry-gate farmer

Full audit report for `prompts/extra-prompts/validity/05-calibration-registry-gate-farmer.md`. Re-derived from the current tree and live probes on 2026-12-29.

## Verdict (after implementation, 2027-01-01)

**ENFORCED — the registry verdict and band verdict are both release gates and must agree.**

- The release command (`scripts/release.ts`) now runs `calibration:report --evidence-out` without `--report-only`, so the calibration step honours its exit code and still writes `dist/calibration-evidence.json`. The report-only/evidence-out conflict is rejected.
- `parseCalibrationEvidence` preserves `v8.registryGate` and `v8.agreement`, `ValidityEvidence.v8` carries them, and V8 fails closed when the registry gate is not ok or when the gates do not agree (`both-pass`). A synthetic all-in-band observation set no longer passes V8 while the registry is blocked.
- Claims join to their own band by source id (falls back to an unambiguous test id), so shared test ids no longer mis-attribute `waterlogging-*` claims to `flowering-heat-onset`. Source-register claims now carry their published band bounds and measured deviation, so the registry's out-of-band check is live.
- `calibrationAcceptanceGate` accumulates every blocker instead of hiding documented deviations behind missing observations.
- `lat.md/engine-support.md#Rules and calibration` names `CalibrationClaim` and its live consumer; `lat.md/validity.md#Calibration and performance` states explicitly that these are release-time author paths with no farmer-agent tool or observation surface, and that the registry verdict is intentionally red on the current catalog (243 estimate-source, 17 missing-source hard blockers that `--accept-provisional` cannot clear).
- No known residual defect from the 2026-12-29 audit remains; the remaining red verdicts are the catalog's intentionally fail-closed provenance gaps, not unimplemented wiring.

## Audit verdict (2026-12-29, preserved)

**BROKEN at the release seam — both verdicts are produced, but they do not gate anything together, and the release workflow's calibration step now throws.**

- Both paths are live and produce independent verdicts. `calibrationReleaseGate` is now reached by a real caller (`scripts/calibration-report.ts#buildCalibrationRelease`); the earlier "zero-caller" note is stale. The band-acceptance path (`evaluateCalibrationBands` → `calibrationAcceptanceGate` → V8 `evaluateCalibration`) is independently live.
- Agreement is computed (`calibrationGateAgreement`), printed by the CLI, and written into the V8 evidence artifact — then **dropped**. `parseCalibrationEvidence` returns only the metrics array, `ValidityEvidence.v8` has no `registryGate`/`agreement` field, and `evaluateCalibration` never reads it. A synthetic all-in-band observation set makes V8 pass while the registry gate is still `blocked` (592 blockers, 238 hard), so the weaker band path wins.
- The release workflow is currently **broken**: `scripts/release.ts:137` still passes `--report-only` together with `--evidence-out`, and `runCalibrationReport` now throws on that combination (live exit 1). The V8 artifact is never written. Even if that throw were removed, `--report-only` forces exit 0, so the registry gate would still never block a release.
- Claim↔band attribution is wrong for 3 claims because the join keys on `band.testId` in a last-write-wins `Map` while 17 testIds are shared by multiple bands (e.g. `stress-threshold-band`). Claims get flagged against the wrong band.
- `CalibrationClaim.band` / `measuredDeviationPct` are never populated by either collector, so the out-of-band branch of `claimBlockers` is dead in production.
- The farmer persona has no surface: `listTools()` returns 526 tools, 0 for calibration bands/registry/release; `buildObservation` exposes no band state. A fixed-seed 365-day season emits no calibration evidence (claims come from the on-disk catalog, not from a run).

## Evidence classes used

- `source-verified` — symbol read and live-caller chain traced in the current tree.
- `runtime-probed` — executed against the current tree on 2026-12-29 (calibration report CLI, function-level registry/band probes, V8 gate probes).
- `season-probed` — fixed-seed CLI probe (`smoke --seed 1`, season `--days 1` manifest).
- `doc-verified` — cited `lat.md` path/heading checked.

## Probe summary

| Probe | Observed result |
|---|---|
| `bun run scripts/calibration-report.ts` | exit 1; `status: blocked`, `agreement: both-blocked`, `gate.ok: false`, 600 blockers |
| `bun run scripts/calibration-report.ts --report-only` | exit 0 (blocked report printed, gate skipped) |
| `bun run scripts/calibration-report.ts --accept-provisional` | exit 1; 238 hard blockers (221 `estimate-source`, 17 `missing-source`) |
| `bun run scripts/calibration-report.ts --report-only --evidence-out <p>` (the `release.ts` command) | **exit 1, throws** `--report-only is for console inspection and cannot write --evidence-out evidence`; no artifact written |
| `collectCalibrationClaims` + `collectSourceRegisterClaims` | 260 + 97 = 357 claims; 354 low / 3 medium / 0 high |
| `buildCalibrationReport(allClaims)` | `status: blocked`, `publishable: false`, 592 blockers (354 low-confidence, 221 estimate-source, 17 missing-source) |
| `calibrationReleaseGate(allClaims)` | `ok: false`, `blocked`, `238 hard calibration blocker(s) cannot be provisionally accepted` |
| `evaluateCalibrationBands(CALIBRATION_BANDS, observations)` | 90 bands: 84 pass, 4 documented, 2 missing-observation |
| `calibrationAcceptanceGate(results)` | `ok: false`; blockers = 2 missing observations |
| `calibrationGateAgreement` truth table | `both-pass` / `band-blocked` / `registry-blocked` / `both-blocked` |
| `parseCalibrationEvidence(<emitted v8 artifact>)` | returns 90 metrics; `registryGate` and `agreement` do not survive |
| V8 `evaluateValidityGates` (current metrics) | `pass: false`; `open acceptance blockers: waterlogging-onset,market-analyst-accuracy,market-analyst-bias; outside calibration bands: flowering-heat-onset` |
| V8 with synthetic all-in-band metrics | `pass: true` while `registryStatus: blocked` (weaker path wins) |
| `listTools()` | 526 tools, 0 calibration band / registry / release tools |
| `farmbench smoke --seed 1` | 4 ticks, `stateHash e4f7b0…`; no calibration fields |
| `farmbench season --days 1 --provider mock --seed 1` | manifest has no calibration fields; report build failed on an unrelated score-schema validation error |

## Report contents

- [01-orientation.md](01-orientation.md) — orientation: what the agent can see of both release paths
- [02-claim-inventory.md](02-claim-inventory.md) — are registry claims collected from a `--seed 1` run?
- [03-registry-report.md](03-registry-report.md) — building the report from claims and its verdict
- [04-band-report.md](04-band-report.md) — the independent band-acceptance verdict
- [05-agreement-check.md](05-agreement-check.md) — comparing the two verdicts
- [06-skip-probe.md](06-skip-probe.md) — omitting one artifact and checking the other path
- [07-release-attempt.md](07-release-attempt.md) — `buildCalibrationRelease` under conflict
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed year evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — anchor/caller verification table

## Method

- All source anchors were resolved against current `src/`, `scripts/` and `lat.md/` (not `lat.md/tests/**`, `lat.md/plans/**`, `lat.md/deferred/**`).
- Runtime probes were run with Bun against the current tree; no source, catalog, config or doc file was modified.
- Probe harnesses lived in `/tmp` only; report directory files were overwritten in place.
