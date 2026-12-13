# Metered-export-outage-lien farmer - agent-readiness v6 audit

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified** against current `src/farmbench` unless labeled otherwise.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Meter truth, the outage event and incident, generator carrying, the shared lien gate on both export tool names, the payoff/release path and the once-keyed settlement are present and reachable. Three Low gaps remain around transfer-switch authority, meter accrual during an outage, and an unresolvable `power_export` collateral id.
- **Economic viability: Not established.** No fixed-seed 365-day run was executed; export revenue versus conversion capital and outage losses was not measured.

Finding counts: Critical 0, High 0, Medium 0, Low 3.

## Index

| Document | Scope |
| --- | --- |
| [01-meter-truth.md](./01-meter-truth.md) | Stage 1: state-metered surplus, caller args ignored |
| [02-outage.md](./02-outage.md) | Stage 2: power_outage event, incident, export pause |
| [03-critical-load.md](./03-critical-load.md) | Stage 3: generator carry, fuel burn, chores |
| [04-lien-gate.md](./04-lien-gate.md) | Stage 4: lien guard on both export tool names |
| [05-release-and-basis.md](./05-release-and-basis.md) | Stage 5: payoff, release, one settlement, NAV basis |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, fixes, regression scenarios |
| [verification.md](./verification.md) | Verified/not verified, queries, environment |

## Prior-audit state

No prior folder/findings existed for this lens in the earlier run. The prompt's re-audit guard lists M104-01..03 as still open; current source shows M104-01 (caller `cause` persisted verbatim) and M104-03 (notice ids keyed by array length) are resolved: `reportGridOutage` normalizes `cause` against a known set, and pledge/release notices use `nextCreditSequence`. M104-02's transfer-switch semantics are re-derived below as MEX-01.
