# Evidence parity, state changes and score effects

## Scope

Published evidence must match the recomputed gates exactly; this file records the parity probes, the state mutations of each publication path, and the effect on score/NAV.

## Parity mechanisms in the code

- `src/farmbench/validity/gates.ts:702-717` — `validityReleaseReport` computes `results = evaluateValidityGates(...)` and `publishable = results.every(pass) && isStrictReleaseProfile(passedIds)`. Gate evidence strings embed both the submitted and recomputed values, e.g. V10 `rankedAttempts=5; minimum=5; smallRankedSample=false; recomputed=match`.
- `src/farmbench/validity/gates.ts:725-745` — `evaluateRankedSample` compares the submitted count to `verifyRankedAttemptCount()` and emits `verifier missing` / `unavailable` / `match` / `mismatch`.
- `src/farmbench/validity/gates.ts:815-951` — V1 requires the submitted seed-set hash, model seed-set hashes, recomputed seed-set hash and both rules/scoring hashes to agree.
- `src/farmbench/validity/evidence.ts:430-438` — `validityEvidenceComplete` re-runs `validityReleaseReport` and requires `publishable` plus zero missing mandatory gates. `missingEvidenceSections` returns the failing gate ids.
- `src/farmbench/validity/publish-gate.ts:293-302` — the submission normalizer writes `v10: { rankedAttemptCount: input.rankedAttemptCount ?? 0 }`; the board-derived count is attached only to the decision object (`:251`) and used as the verifier (`:125-127`).

## Parity probes

| Submission | Board/attempts | V10 gate evidence | Parity |
|---|---|---|---|
| `v10.rankedAttemptCount = 5` | board `runCount: 5` | `rankedAttempts=5; smallRankedSample=false; recomputed=match` | exact match |
| `v10.rankedAttemptCount = 5` | board `runCount: 1` | `rankedAttempts=5; smallRankedSample=false; recomputed=mismatch` | mismatch rejected |
| no `v10` in evidence | board `runCount: 5` | `rankedAttempts=0; smallRankedSample=true; recomputed=mismatch` (decision `rankedAttemptCount: 5`) | **F3**: gate evidence disagrees with the board |
| no `v10` in evidence | board `runCount: 1` | `rankedAttempts=0; smallRankedSample=true; recomputed=mismatch` | refused (fail-closed) |
| no `v10`, no board, no attempts | none | `rankedAttempts=0; smallRankedSample=true; recomputed=unavailable` | refused (fail-closed) |

`validityReleaseReport({}, {})` -> `publishable:false` with 10 mandatory gate rows (`V1..V9,V13`), each `pass:false, evidence:'required evidence was not supplied'`; `validityEvidenceComplete({}, {})` -> `false`.

The one divergence is **F3**: when the board is the only source, the gate evidence reports `rankedAttempts=0` rather than the board's count. No exploitable pass results (it fails closed), but the published evidence string does not reflect the recomputed board value.

## State changes

| Path | State change |
|---|---|
| `farmbench publish` (approved) | `emitted: false`; no artifact written. With `--out`, writes the decision JSON only. |
| `farmbench publish` (refused) | no artifact; exit 1; optional `--out` decision JSON. |
| `farmbench validity` | optional `--out` decision JSON; exit 0/1. |
| `bun run validity:gates --collect` | optional `--out` evidence JSON; exit 1 when not publishable. |
| `farmbench season` | writes `report.json` (and `validity.json` when a release was computed); writes `leaderboard.json` only when publishable and `publication:true` did not throw. |
| `farmbench leaderboard` | **writes `leaderboard.json` even for a one-run board** (F2); exit 0. |
| library `evaluatePublicationGate` / `validityReleaseReport` | pure; no writes. |

No state mutation touches farm engine state (`run.sqlite`, `state`, inventories, cash, NAV) on any of these paths; the reads are sealed manifests and score cards.

## Score effects

None. The publication gate never recomputes or re-marks NAV; `currentNav` / `medianTerminalNavCents` are copied from validated records. A one-run board that is emitted by the leaderboard CLI carries its true NAV (`medianTerminalNavCents`), and the sample gate's only effect is to set `smallSample: true` and (in the gate) `pass:false`. Forcing a one-attempt board through would not change the score, only its eligibility — which is exactly what the refusal records.

## `validityEvidenceComplete` parity note (F5)

`lat.md/validity-evidence.md#Automated evidence assembly` states that `requireAllGates: false` "restores the legacy nine-result check". Because `validityEvidenceComplete` first returns on `!report.publishable` and `validityReleaseReport` only sets `publishable` when the strict 13-gate profile is present, the `report.results.length >= 9` branch at `src/farmbench/validity/evidence.ts:437` is unreachable. The documented legacy path no longer exists.
