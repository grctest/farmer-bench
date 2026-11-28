# 05 — Calibration-registry-gate farmer: re-run against current source

Audit lens: registry claims and band acceptance agree on release status. Re-run 2026-11-28; stale deliverables replaced wholesale.

Design basis: `lat.md/engine-support.md#Rules and calibration`, `lat.md/validity.md#Calibration and performance`, `lat.md/scripts-and-tooling.md#Calibration and release`, `README.md`.

## Verdict

**AGREEMENT WORKS, BUT IS CLI-ONLY.** `buildCalibrationRelease.ok` ANDs both paths, so a weaker path cannot publish while the other blocks. `[runtime-probed]` both paths currently say `blocked`. Open findings: 2 (1 medium, 1 low).

## Stage index

1. [Orientation](01-orientation.md) · 2. [Claim inventory](02-claim-inventory.md) · 3. [Registry report](03-registry-report.md) · 4. [Band report](04-band-report.md) · 5. [Agreement check](05-agreement-check.md) · 6. [Skip probe](06-skip-probe.md) · 7. [Release attempt](07-release-attempt.md) · 8. [Evidence and settlement](08-evidence-and-settlement.md) · 9. [Findings and fixes](findings-and-fixes.md)

## Probe log (re-run 2026-11-28 against current source)

| Command / harness | Observed result |
|---|---|
| `/workspace/.bun/bin/bun --version` | 1.4.5 (bun available at `/workspace/.bun/bin/bun`) |
| `bun run farmbench smoke --seed 1` | `m0_noop_clock_smoke`; 4 phase ticks; stateHash `e4f7b0d0…58e8a56` |
| `bun run farmbench publish <nested v1..v10 evidence>` | exit 2; **all** V1–V10 `required evidence was not supplied` |
| `bun run farmbench publish <flat ValidityEvidenceInput>` | exit 2; V1,V3,V10 fail (no verifier/board); V2,V4–V9 pass |
| custom bun harness `/tmp/opencode/probe-022-validity.ts` | empty report 9/9 fail; all-null knobs V1 fail; pinned knobs V1 pass with verifier, fail without; V3 fails with missing/null verifier; waiver expired/out-of-range/wrong-sourceVersion all rejected |
| `bun run reference:check` | **FAILS** — seed-2 `finalHash`, `terminalNavCents` (8632619 != 8626432), `profitCents` (-26548381 != -26554568) drift; README.md + lat.md/validity-evidence.md prose drift |
| `bun run calibration:report -- --report-only` | `status: blocked`; 560 blockers; bands 91 total / 82 pass / 7 documented / 2 missing; gate blocked; 5 accepted, 2 rejected deviations |
| git blame | replay-base fix `d65e9624` (2026-11-28), waiver sourceVersion fix `d65e9624`, V1/V3 fail-closed `285efe96`/`d65e9624`, numeric drift fields `e52d9538` |

Evidence labels: `[source-verified]` = current source read with a live-caller chain; `[runtime-probed]` = command/harness executed; `[committed-artifact]` = checked-in artifact or git blame. No source, test, config, lat.md, prompt or reference artifact was modified.
