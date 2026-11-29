# Weed-tool ladder and resistance — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — same-mode resistance has two live callers, a single cross-season authority and a live spray gate; the residual gaps are a stale 'advisory-only' premise, engine-constant ladder prices and a carryover plant-back gap elsewhere in the shared chain |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized |

Method: read-only, source-first at **HEAD `b170effb`**. Intent from `lat.md/crops.md`, `compliance-trade.md`, `precision-agronomy.md#Pest pressure`, `enterprise-economics.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md` and root docs. No `bun test`, check chain, dispatcher probe or model provider.

## Entity under audit

`weed-tool ladder and resistance`: the herbicide/weeder/hoe ladder and same-mode resistance (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix conflict).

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
| WD-02 | Medium | `projectResistanceTrajectory` is a live settlement seed, not advisory-only as the prompt claims |
| WD-04 | Low | Weed-ladder costs are engine constants with no catalog row |
| WD-01 | Medium | Carryover (shared chain) lacks a residue-derived hard plant-back refusal |

## Stage documents

stages 1–8: [identity-state](stage-01-identity-state.md), [dynamics-live-callers](stage-02-dynamics-live-callers.md), [advisory-separation](stage-03-advisory-separation.md), [control-decision-economics](stage-04-control-decision-economics.md), [cross-season-persistence](stage-05-cross-season-persistence.md), [observation-alerts](stage-06-observation-alerts.md), [failure-modes-recovery](stage-07-failure-modes-recovery.md), [profit-invariants-repeatability](stage-08-profit-invariants-repeatability.md).

## Supporting documents

[findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md). Re-audited 2026-11-28 at HEAD `b170effb`.
