# Flower cooler (infrastructure asset) — agentic readiness audit

**Prompt:** `prompts/plan-prompt/infrastructure-09-flower-cooler.md`
**Entity:** the `flower_cooler` structure plus its linked `flower_cooler` infrastructure asset.
**Evidence setup:** seed `42`, ruleset `realism_v1` (the only ruleset), opening scenario `standard` diversified farm, horizon 365 days (`yearIndex 0`, days 1–365).
**Evidence classes:** source-verified = read from current `src/`; committed-artifact = checked-in test/reference (never re-executed); runtime-probed = none.
**Runtime:** **not re-probed.** No dispatcher probe was authorized, so no path success/failure is claimed.

## Overall verdict

**Partially functional** (technically), with two Critical defects in the money path.

- **Technical support: Partially functional.** Contrary to the prompt's opening premise, current source has the `flower_cooler` kind, a bunch-capacity `StructureState`, a build tool, a hold gate, a nightly decay caller and harvest/sale enabling gates. The defects are in valuation and disposal: building appends both a 500,000c structure and a 400,000c infrastructure asset against 400,000c cash, minting 500,000c of NAV (FC-C1, Critical); selling the structure leaves the asset behind so NAV is retained and a rebuild crashes on the duplicate asset id (FC-C2, Critical); a failed cooler asset with condition above 20 does not accelerate spoilage (FC-H1, High). The shared infrastructure-asset clock and storm-stamp defects also apply (H-01, H-02).
- **Economic result: Not verifiable.** No fixed-seed entity-level run. Source arithmetic: 400,000c build, a nightly energy/handling charge, 15,000c repairs, and grade preservation that is real but unquantified here.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 2 |
| High | 3 |
| Medium | 0 |
| Low | 3 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Identity, catalog, discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Functional |
| 2 Construction | [stage-02-construction.md](stage-02-construction.md) | Functional at the tool; NAV mint (FC-C1) |
| 3 Bunch capacity and entry gate | [stage-03-capacity-entry-gate.md](stage-03-capacity-entry-gate.md) | Functional |
| 4 Holding temperature and RH | [stage-04-holding-temperature-rh.md](stage-04-holding-temperature-rh.md) | Functional; setpoints fixed (FC-L2) |
| 5 Nightly decay and grade | [stage-05-nightly-decay-grade.md](stage-05-nightly-decay-grade.md) | Partially functional (FC-H1) |
| 6 Decay to price | [stage-06-decay-to-price.md](stage-06-decay-to-price.md) | Functional |
| 7 Inspection, failure, repair, weather | [stage-07-inspection-failure-repair-weather.md](stage-07-inspection-failure-repair-weather.md) | Partially functional (H-01, H-02) |
| 8 Cooler as an enabling tool | [stage-08-enabling-tool.md](stage-08-enabling-tool.md) | Functional |
| 9 Operating cost and labour | [stage-09-operating-cost-labour.md](stage-09-operating-cost-labour.md) | Partially functional (FC-L1) |
| 10 Observation and recovery | [stage-10-observation-recovery.md](stage-10-observation-recovery.md) | Functional |
| 11 Resale and NAV | [stage-11-resale-nav.md](stage-11-resale-nav.md) | Not functional (FC-C1, FC-C2) |
| 12 Failure modes and recovery | [stage-12-failure-modes-recovery.md](stage-12-failure-modes-recovery.md) | Partially functional (FC-C2, FC-H1) |
| 13 Profit, invariants, repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Not verifiable (economics) |

Method, queries and evidence-class summary: [verification.md](verification.md).
