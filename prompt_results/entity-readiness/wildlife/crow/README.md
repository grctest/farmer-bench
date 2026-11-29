# Crow pressure — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the crow pressure/damage/control loop is live and settled; the residual gaps are stale prompt claims (pressure formula, damage cap, active-days window, cap provenance) |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized |

Method: read-only, source-first at **HEAD `b170effb`** (prior pack: `b22a8a34`). Intent from `lat.md/precision-agronomy.md#Vertebrate pests`, `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md` and root docs. No `bun test`, check chain, dispatcher probe or model provider.

## Entity under audit

`crow` vertebrate pressure: peak day 200, spread 100, vulnerable days 40–260 in source (prompt claims 40–140), 0.025 damage/animal-day.

## Persona (recorded, not executed)

Seed 3 (`committed-artifact`), ruleset `standard`, canonical opening scenario, 365-day horizon; runtime **not re-probed**.

## Evidence labels

`source-verified` = direct read at HEAD `b170effb` + caller sweeps; `committed-artifact` = dated prose/JSON; `runtime-probed` = none; `historical` = prior traceability only.

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 1 | 2 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| WLD-crow-02 | High | Prompt pressure formula stale; source is a stream-addressed triangular draw with no 0.25 baseline |
| WLD-crow-01 | Medium | Damage cap 0.18 in source, not 0.4 |
| WLD-crow-07 | Low | Prompt active-days 40–140 vs source 40–260 |

## Stage documents

stages 1–8: [identity-profile](stage-01-identity-profile.md), [seeded-seasonal-pressure](stage-02-seeded-seasonal-pressure.md), [economic-threshold-floor](stage-03-economic-threshold-floor.md), [live-damage-path](stage-04-live-damage-path.md), [control-installation](stage-05-control-installation.md), [observation-alerts](stage-06-observation-alerts.md), [failure-recovery](stage-07-failure-recovery.md), [profit-invariants-repeatability](stage-08-profit-invariants-repeatability.md).

## Supporting documents

[findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md). Re-audited 2026-11-28 at HEAD `b170effb`.
