# Weed-tool ladder and resistance — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — seedbank/carryover dynamics, the priced tool ladder and resistance are wired to live state and settlement; the remaining gaps are stale advisory-only premises, a missing hard plant-back refusal and un-backed cost provenance. |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized; the published whole-farm scripted-year result is a `committed-artifact`, not a per-entity margin. |

Method: read-only, source-first. Focused direct reads plus keyword sweeps of non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with root `README.md` and `CHANGELOG.md`, established intent; findings were then formed from current `src/` and catalog data before any prior audit pack was consulted. No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Entity under audit

one herbicide/weeder/hoe ladder with same-mode resistance that now reaches settlement. Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Persona (recorded, not executed)

- **Seed:** 3 (the only profitable published `committed-artifact` seed); **not re-probed**.
- **Ruleset:** `standard` (`README.md:13`). **Opening scenario:** canonical standard farm.
- **Horizon:** 365 days across the four phase clocks (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/clock.ts`).
- **Posture:** source-first, read-only. No `bun test`, no full `bun run check` chain, no dispatcher probe, no live model provider. Runtime behavior is explicitly **not re-probed**.

## Evidence labels

| Label | Meaning |
|---|---|
| `source-verified` | Direct read of current `src/` or catalog data on 2026-11-27 with exact file/symbol and, where known, line number. |
| `committed-artifact` | Dated prose/JSON in `lat.md/`, `README.md`, `CHANGELOG.md` or prior audit packs; intent/dated evidence, not proof of today's runtime. |
| `runtime-probed` | Fixed-seed public-dispatcher execution. **None in this audit** — no operator authorization was given. |
| `historical` | Prior-report claim retained only for finding-ID traceability; never used to establish current status. |

Source-derived arithmetic is used to prove mechanics and impossibilities only; it
never asserts that a 365-day dispatcher run succeeded.

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 2 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| WFD-01 | Medium | `projectResistanceTrajectory` is no longer advisory-only: it seeds settled resistance |
| WFD-03 | Low | `projectWeedSeedbank` now has a live read caller but still never reaches settlement |
| WFD-05 | Verdict-level | Economic viability is not verifiable without an authorized fixed-seed dispatcher probe |

## Stage documents

| Stage | Focus | Gate bottom line |
|---|---|---|
| [stage-01-identity-state.md](stage-01-identity-state.md) | Identity and state | PASS |
| [stage-02-dynamics-live-callers.md](stage-02-dynamics-live-callers.md) | Dynamics and live callers | PASS |
| [stage-03-advisory-separation.md](stage-03-advisory-separation.md) | Advisory separation | FAIL on two stale premises |
| [stage-04-control-decision-economics.md](stage-04-control-decision-economics.md) | Control decision and economics | PASS with provenance caveat |
| [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md) | Cross-season persistence | PASS |
| [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | Observation and alerts | PASS |
| [stage-07-failure-modes-recovery.md](stage-07-failure-modes-recovery.md) | Failure modes and recovery | PASS |
| [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | Profit, invariants and repeatability | NOT VERIFIABLE (technical support partly proven) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — documents read, trace chain, caller searches, evidence classes and what was not probed.
