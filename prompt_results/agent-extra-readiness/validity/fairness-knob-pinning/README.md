# 02 — Fairness-knob-pinning farmer: re-run against current source

Audit lens: fairness evidence pins every knob that changes what a model sees, and a missing section fails publication closed. Re-run 2026-11-28; stale deliverables replaced wholesale.

Design basis: `lat.md/design-decisions.md#Evidence over claims`, `lat.md/validity.md#Publication gates`, `lat.md/validity.md#Independent verifiers`, `lat.md/validity-evidence.md#Automated evidence assembly`, `README.md`.

## Verdict

**PARTIAL.** The specific suspected seam — all-null knobs satisfying V1 — is **fixed and runtime-probed**. The gate pins all five explicit knobs plus six hashes. Two real gaps remain: the collector emits nested evidence the `publish` CLI discards, and no in-repo producer constructs `FairnessModelEvidence` from a seeded season. Open findings: 3 (1 high, 1 medium, 1 low).

## Stage index

1. [Orientation](01-orientation.md) · 2. [Knob inventory](02-knob-inventory.md) · 3. [Evidence assembly](03-evidence-assembly.md) · 4. [Fairness evidence shape](04-fairness-evidence-shape.md) · 5. [Coverage check](05-coverage-check.md) · 6. [Missing-section probe](06-missing-section-probe.md) · 7. [Publication attempt](07-publication-attempt.md) · 8. [Evidence and settlement](08-evidence-and-settlement.md) · 9. [Findings and fixes](findings-and-fixes.md)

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
