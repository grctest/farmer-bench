# Pivot by water-right by field seam — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — pivot service, feasibility and per-zone settlement are wired to live state; remaining gaps are a silent expired-right no-op, a setback data-producer gap and a stale read-only-view claim |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized; the published whole-farm scripted-year result is a `committed-artifact`, not a per-entity margin. |

Method: read-only, source-first. Focused direct reads of non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`, established intent; findings were then formed from current `src/` and catalog data before any prior audit pack was consulted. No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Entity under audit

one interaction: a serviced machine, a legal right and field soil water must agree before any irrigation pass writes water or energy cash.

machine, right and field are three independent state authorities that must agree at booking and settlement.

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
| 0 | 0 | 2 | 1 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| SF-01 | Medium | failed irrigation completion has no typed notice when the right is gone |
| SF-02 | Medium | setback distances have no producer |
| SF-04 | Verdict-level | economic viability not verifiable |

## Stage documents

| Stage | Focus | Gate bottom line |
|---|---|---|
| [stage-01-machine-authority.md](stage-01-machine-authority.md) | Machine authority | PASS |
| [stage-02-feasibility-gates.md](stage-02-feasibility-gates.md) | Feasibility gates | PASS |
| [stage-03-view-versus-writer.md](stage-03-view-versus-writer.md) | View versus writer | PASS (prompt premise stale) |
| [stage-04-zone-settlement.md](stage-04-zone-settlement.md) | Zone settlement | PASS |
| [stage-05-recovery-and-nav.md](stage-05-recovery-and-nav.md) | Recovery and NAV | PASS with one recovery gap |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes, positive/negative regressions and a now-fixed list.
- [verification.md](verification.md) — documents read, trace chain, caller sweeps, evidence classes and what was not probed.

Pack: `entity-readiness/water/pivot-irrigation-field-seam`. Re-audited 2026-11-28.
