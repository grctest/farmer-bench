# Performance-budget-gate farmer — audit index

Persona: an AI agent playing a fixed-seed 365-day season, auditing **one narrow lens** — whether performance budgets compare against a committed baseline and **gate** publication, rather than merely emit advisory profiles.

- Scope: `lat.md/validity.md#Calibration and performance`, `#Performance profile evidence`, `#Publication gates`, `lat.md/validity-evidence.md`, `README.md`.
- Seed: `--seed 1` dispatcher/simulation probes plus `scripts/validity-gates.ts --self-check`, all run through the public tool surface on a clean mirror of the repo (no live model provider).
- Verdict: the **per-sample budget check works**, but the **committed baseline comparison is advisory/dead**, and **no performance failure — budget or baseline — can block a release**.

## Stage documents (section 3 loop)

| # | Stage | Doc | One-line result |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Docs describe a gating contract the public surface does not expose. |
| 2 | Measure | [02-measure.md](02-measure.md) | `--self-check` runs `runPerformanceSuite`; all six `PERFORMANCE_BUDGETS` labels fire and pass. |
| 3 | Per-sample check | [03-per-sample-check.md](03-per-sample-check.md) | `checkBudget` sets `pass` correctly; failure exists only in memory. |
| 4 | Baseline compare | [04-baseline-compare.md](04-baseline-compare.md) | `comparePerformanceProfile`/`PERFORMANCE_BASELINE` have no production caller. |
| 5 | Breach probe | [05-breach-probe.md](05-breach-probe.md) | Inflating p95 produces a `pass:false` string that nothing consumes. |
| 6 | Calibration gate | [06-calibration-gate.md](06-calibration-gate.md) | `calibrationAcceptanceGate` decides inside a report, not at publication. |
| 7 | Release wiring | [07-release-wiring.md](07-release-wiring.md) | `RELEASE_COMMANDS` contains no performance/calibration gate. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | A breach annotates a profile; it cannot block a publish decision. |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — 7 severity-ranked findings, each with a live-caller chain or a fixed-seed probe and an exact file/symbol fix.

## Probe artifacts (raw observations)

All probes were executed with `bun` 1.4.4 against a byte-identical mirror of the repo at `/var/tmp/perfbudget-run` (the workspace mount was intermittently returning `EIO`; a complete local mirror was used so results are real and reproducible, not fabricated).

- `scripts/validity-gates.ts --self-check --pretty` → exit 0; `performance.pass=true`, all six budget checks pass, `release.publishable=false` (V1–V5 and V8 fail closed for missing evidence), self-check `pass=true`.
- `runDispatcherNoopYear('1')` → `steps=1460`, `navCents=21175513`, `finalHash=c97991bf…f83a1b`; public `get_observation` returned an `ok:true` envelope.
- `runPerformanceProfile({samples:4,warmupSamples:1})` → 7 samples; `comparePerformanceProfile` pass on real data.
- Inflated `scoring_full.p95Ms` from 1 ms to 751 ms (tolerance limit 750 ms) → `comparePerformanceProfile` returned `pass:false`, `failures:["scoring_full: p95 751ms > 750ms"]`; `validityReleaseReport` unchanged, with **no performance gate id**.
