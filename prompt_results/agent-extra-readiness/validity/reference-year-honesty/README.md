# 03 — Reference-year-honesty farmer: re-run against current source

Audit lens: reference-year artifacts are recomputed from committed seeds (finalHash, outcome, NAV, profit, lot counts) and checked for drift, with no profitability floor on the reference itself. Re-run 2026-11-28; stale deliverables replaced wholesale.

Design basis: `lat.md/validity-evidence.md#Baselines`, `lat.md/validity.md#Publication gates`, `lat.md/scripts-and-tooling.md#Calibration and release`, `README.md`.

## Verdict

**HONEST CHECK, STALE ARTIFACT.** The boolean-only drift seam is **resolved** — the check compares all numeric fields and hashes. However `bun run reference:check` currently **FAILS** on the committed artifact (seed-2 hash/NAV/profit drift plus stale prose), and the drift verdict is not wired into the release workflow. Open findings: 2 (1 high, 1 medium). One low/informational note on the deliberate absence of a profitability floor.

## Stage index

1. [Orientation](stage-1-orientation.md) · 2. [Reference run](stage-2-reference-run.md) · 3. [Artifact read](stage-3-artifact-read.md) · 4. [Independent recompute](stage-4-independent-recompute.md) · 5. [Drift check](stage-5-drift-check.md) · 6. [Boolean-only probe](stage-6-boolean-only-probe.md) · 7. [Profitability-floor probe](stage-7-profitability-floor-probe.md) · 8. [Evidence and settlement](stage-8-evidence-and-settlement.md) · 9. [Findings and fixes](findings-and-fixes.md)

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
