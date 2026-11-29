# Weed seedbank — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — live dynamics, bounded state, live Night writer, alerts and settled weed cost are wired; the residual gaps are a projection boundary that is live-advisory rather than dead, a residue-based plant-back gap elsewhere in the shared chain, and engine-constant ladder prices |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized |

Method: read-only, source-first at **HEAD `b170effb`**. Intent from non-test `lat.md/*.md` (`crops.md`, `compliance-trade.md`, `precision-agronomy.md`, `enterprise-economics.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`) and root docs; findings re-derived from `src/` before prior reports. No `bun test`, check chain, dispatcher probe or model provider.

## Entity under audit

`weed seedbank`: a 0–1 soil seedbank that grows (`(escaped ? 0.06 : 0.01)×days`), is controlled (`−0.18`) and suppressed by cover (`−0.05×days`), clamped 0..1.

## Persona (recorded, not executed)

Seed 3 (`committed-artifact`), ruleset `standard`, canonical opening scenario, 365-day horizon; runtime **not re-probed**.

## Evidence labels

`source-verified` = direct read at HEAD `b170effb` + caller sweeps; `committed-artifact` = dated prose/JSON; `runtime-probed` = none; `historical` = prior traceability only.

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 1 | 2 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| WD-02 | Medium | `projectResistanceTrajectory` (shared chain) is a live settlement authority, not advisory-only as documented |
| WD-03 | Low | `projectWeedSeedbank` has a live advisory reader but still never settles; prompt 'no caller' premise stale |
| WD-04 | Low | Weed-ladder costs are engine constants with no catalog row |

## Stage documents

stages 1–8: [identity-state](stage-01-identity-state.md), [dynamics-live-callers](stage-02-dynamics-live-callers.md), [advisory-separation](stage-03-advisory-separation.md), [control-decision-economics](stage-04-control-decision-economics.md), [cross-season-persistence](stage-05-cross-season-persistence.md), [observation-alerts](stage-06-observation-alerts.md), [failure-modes-recovery](stage-07-failure-modes-recovery.md), [profit-invariants-repeatability](stage-08-profit-invariants-repeatability.md).

## Supporting documents

[findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md). Re-audited 2026-11-28 at HEAD `b170effb`.
