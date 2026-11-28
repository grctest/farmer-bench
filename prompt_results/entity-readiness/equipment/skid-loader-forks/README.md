# Entity readiness — `skid_loader_forks` (Skid loader pallet forks)
**Overall verdict: Partially functional.** Technical support: source-verified end to end with one Medium workflow gap and one Low observation drift. Economic viability: not evidenced by a per-entity fixed-seed path.
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed for this audit.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.

Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.
## Scope guardrails

Only `skid_loader_forks` and the `construct` work it enables are in scope. The base skid loader, structures and contractors are examined only where an attachment action depends on them. The three attachments are proven distinct by catalog id and machine record, never collapsed into a caller label.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| FRK-02 | Medium | Configure-before-bind workflow refused |
| FRK-03 | Medium | Entity economics and repeatability not evidenced |
| FRK-04 | Low | Fuel attribution and published-rate drift |
| FRK-05 | Low | Prompt framing implies an operation the catalog does not expose |

## Now-fixed items

| ID | Prior severity | Finding |
|---|---|---|
| FRK-01 | was High | RESOLVED — attachment-specific construct gate unreachable from public tool |
| FRK-DOC | was Low | RESOLVED — repair-quote basis documentation drift |

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 01 | [Identity and catalog](stage-01-identity-catalog.md) | Functionally supported in source | none |
| 02 | [Acquisition and distinctness](stage-02-acquisition-distinctness.md) | Functionally supported in source | none |
| 03 | [Configuration and mount](stage-03-configuration-mount.md) | Partially functional | FRK-02 |
| 04 | [Construction work enabled](stage-04-construction-work.md) | Functionally supported in source | none |
| 05 | [Field conditions and wear](stage-05-field-conditions-wear.md) | Partially functional | FRK-04 |
| 06 | [Service, repair and lay-up](stage-06-service-repair-layup.md) | Functionally supported in source | none |
| 07 | [Observation and alerts](stage-07-observation-alerts.md) | Partially functional | FRK-04 |
| 08 | [Resale and NAV](stage-08-resale-nav.md) | Functionally supported in source | none |
| 09 | [Failure modes and recovery](stage-09-failure-modes-recovery.md) | Functionally supported in source | none |
| 10 | [Profit, invariants and repeatability](stage-10-profit-invariants-repeatability.md) | Partially functional | FRK-03, FRK-05 |

## Artifacts

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions, resolved items.
- [verification.md](verification.md) — symbol-level verification and evidence classes.
