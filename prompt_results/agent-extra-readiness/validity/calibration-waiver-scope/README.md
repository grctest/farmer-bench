# 04 — Calibration-waiver-scope farmer: re-run against current source

Audit lens: deviation reviews cannot keep a band green outside their scope. Re-run 2026-11-28; stale deliverables replaced wholesale.

Design basis: `lat.md/validity.md#Calibration and performance`, `lat.md/design-decisions.md#Evidence over claims`, `README.md`.

## Verdict

**SCOPE ENFORCEMENT WORKS.** The suspected seam — expired/out-of-range/wrong-sourceVersion waivers accepted — is **fixed and runtime-probed** (commit `d65e9624`). Open findings: 3 (2 low, 1 medium): no in-run tool surface for band evaluation, expiry pinned to a fixed `asOf`, and the current calibration report is blocked.

## Stage index

1. [Orientation](stage-1-orientation.md) · 2. [Band evaluation](stage-2-band-evaluation.md) · 3. [Deviation lookup](stage-3-deviation-lookup.md) · 4. [Scope validation](stage-4-scope-validation.md) · 5. [Expiry check](stage-5-expiry-check.md) · 6. [Waiver probe](stage-6-waiver-probe.md) · 7. [Acceptance gate](stage-7-acceptance-gate.md) · 8. [Evidence and settlement](stage-8-evidence-and-settlement.md) · 9. [Findings and fixes](findings-and-fixes.md)

## Evidence files

Fresh probe outputs are in `evidence/` (replacing stale artifacts from the previous run).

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
