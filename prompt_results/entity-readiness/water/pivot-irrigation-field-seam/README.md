# Pivot by water-right by field seam (two-entity interaction) — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — pivot service, feasibility and per-zone settlement are wired to live state; the remaining gaps are a silent expired-right no-op at completion, a setback data-producer gap and a stale read-only-view claim. |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized; the published whole-farm scripted-year result is a `committed-artifact`, not a per-entity margin. |

Method: read-only, source-first. Focused direct reads plus keyword sweeps of non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with root `README.md` and `CHANGELOG.md`, established intent; findings were then formed from current `src/` and catalog data before any prior audit pack was consulted. No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Entity under audit

one seam: serviced machine + legal right + field soil water must agree before any irrigation pass writes water or energy cash. Read the whole loop as: the machine, the right and the field are three independent state authorities that must agree at both booking and settlement.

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
| 0 | 0 | 2 | 1 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| SF-01 | Medium | A failed irrigation pass has no typed completion notice when the right is gone |
| SF-02 | Medium | Setback distances that would gate the seam have no producer |
| SF-04 | Verdict-level | Economic viability is not verifiable without an authorized fixed-seed dispatcher probe |

## Stage documents

| Stage | Focus | Gate bottom line |
|---|---|---|
| [stage-01-machine-authority.md](stage-01-machine-authority.md) | Machine authority | PASS |
| [stage-02-feasibility-gates.md](stage-02-feasibility-gates.md) | Feasibility gates | PASS |
| [stage-03-view-versus-writer.md](stage-03-view-versus-writer.md) | View versus writer | PASS (prompt premise stale) |
| [stage-04-zone-settlement.md](stage-04-zone-settlement.md) | Zone settlement | PASS |
| [stage-05-recovery-and-nav.md](stage-05-recovery-and-nav.md) | Recovery and NAV | PASS with one recovery gap |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — documents read, trace chain, caller searches, evidence classes and what was not probed.
