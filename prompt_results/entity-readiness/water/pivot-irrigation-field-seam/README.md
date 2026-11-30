# Pivot by water-right by field seam — agentic-readiness audit
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: SF-04 — Verdict-level: economic viability is not verifiable without an authorized fixed-seed dispa

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — machine authority, feasibility gates, view/writer separation and zone settlement are wired to live state; the residual gaps are an inert setback gate, a silent expired-right no-op and a stale 'no live caller' premise |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized |

Method: read-only, source-first against **HEAD `b170effb`**. Intent from non-test `lat.md/*.md` (Water rights, Irrigation timing, Variable rate, entity-readiness implementation), root docs; findings re-derived from `src/` before consulting prior reports. No `bun test`, check chain, dispatcher probe or model provider.

## Entity / seam under audit

A serviced machine, a legal water right and field soil water must agree before any irrigation pass writes persisted water or energy cash.

## Persona (recorded, not executed)

Seed 3 (`committed-artifact`), ruleset `standard`, canonical opening scenario, 365-day horizon; runtime **not re-probed** (no operator authorization).

## Evidence labels

`source-verified` = direct read at HEAD `b170effb` with caller sweeps; `committed-artifact` = dated prose/JSON, not runtime proof; `runtime-probed` = none; `historical` = prior-report traceability only.

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 1 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| SF-01 | Medium | A pass completing after right expiry silently no-ops with no notice or enabling tool |
| SF-02 | Medium | Setback distances that would gate the seam have no opening-state producer |
| SF-03 | Low | The 'fieldWaterBudgetView has no live caller' premise is stale |

## Stage documents

| Stage | Focus | Gate bottom line |
|---|---|---|
| [stage-01-machine-authority.md](stage-01-machine-authority.md) | Machine authority | PASS |
| [stage-02-feasibility-gates.md](stage-02-feasibility-gates.md) | Feasibility gates | PASS with one inert sub-gate (SF-02) |
| [stage-03-view-versus-writer.md](stage-03-view-versus-writer.md) | View versus writer | PASS (writer separation intact) |
| [stage-04-zone-settlement.md](stage-04-zone-settlement.md) | Zone settlement | PASS |
| [stage-05-recovery-and-nav.md](stage-05-recovery-and-nav.md) | Recovery and NAV | PARTIAL (SF-01, SF-03) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

Pack: `entity-readiness/water/pivot-irrigation-field-seam`. Re-audited 2026-11-28 against HEAD `b170effb`.
