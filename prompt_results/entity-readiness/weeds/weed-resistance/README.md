# Weed-tool ladder and resistance — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — seedbank/carryover dynamics, the priced ladder and resistance are wired to live state and settlement; remaining gaps are stale advisory-only premises, a residue plant-back refusal that is only a violation flag and un-backed cost provenance |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized; the published whole-farm scripted-year result is a `committed-artifact`, not a per-entity margin. |

Method: read-only, source-first. Focused direct reads of non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`, established intent; findings were then formed from current `src/` and catalog data before any prior audit pack was consulted. No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Entity under audit

the weeder/hoe/herbicide ladder and same-mode resistance derived from persisted work orders.

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Persona (recorded, not executed)

- **Seed:** 3 (the only profitable published `committed-artifact` seed); **not re-probed**.
- **Ruleset:** `standard` (root `README.md`). **Opening scenario:** canonical standard farm.
- **Horizon:** 365 days across the four phase clocks (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/clock.ts`).
- **Posture:** source-first, read-only. No `bun test`, no full `bun run check` chain, no public-dispatcher probe, no live model provider. Runtime behavior is explicitly **not re-probed**.

## Evidence labels

| Label | Meaning |
|---|---|
| `source-verified` | Direct read of current `src/` or catalog data on 2026-11-28 with exact file/symbol; caller sweeps used to confirm liveness. |
| `committed-artifact` | Dated prose/JSON in `lat.md/`, root `README.md` or `CHANGELOG.md`; intent/evidence of a past change, not proof of today's runtime. |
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
| WF-D-01 | Medium | resistance projection is settled, not advisory-only |
| WF-D-02 | Medium | carryover residue has no hard plant-back refusal |
| WF-D-04 | Low | weed-ladder costs lack catalog provenance |

## Stage documents

| Stage | Focus | Gate bottom line |
|---|---|---|
| [stage-01-identity-state.md](stage-01-identity-state.md) | Identity and state | PASS |
| [stage-02-dynamics-live-callers.md](stage-02-dynamics-live-callers.md) | Dynamics and live callers | PASS (previous wiring gaps resolved) |
| [stage-03-advisory-separation.md](stage-03-advisory-separation.md) | Advisory separation | FAIL on stale 'no production caller' premises |
| [stage-04-control-decision-economics.md](stage-04-control-decision-economics.md) | Control decision and economics | PASS with provenance caveat |
| [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md) | Cross-season persistence | PASS |
| [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | Observation and alerts | PASS |
| [stage-07-failure-modes-recovery.md](stage-07-failure-modes-recovery.md) | Failure modes and recovery | PASS |
| [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | Profit, invariants and repeatability | NOT VERIFIABLE (technical support partly proven) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes, positive/negative regressions and a now-fixed list.
- [verification.md](verification.md) — documents read, trace chain, caller sweeps, evidence classes and what was not probed.

Pack: `entity-readiness/weeds/weed-resistance`. Re-audited 2026-11-28.
