# Risk-first / insurance-and-survival farmer audit

Audit of the defensive farming loop: buy crop and non-crop cover, keep upkeep and
payables current, respond to incidents, file/appeal losses, claim disaster aid and
stay solvent for 365 days.

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`/check chain/model provider run)

## Overall verdict: **Partially functional -> Partially functional** (re-verified; no change)

Technical support: the crop-claim, non-crop-claim, appeal, incident-response and
terminal-settlement paths are source-wired end to end (registry → handler → engine
mutation → Night caller → ledger → observation). One Low observability gap remains
around incident loss recurrence.

Economic result: **not established**. No runtime run was performed, so neither
persona profitability nor survival is claimed; source alone cannot prove the
dispatcher path succeeds.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source-supported) |
| 2. Coverage | [stage-2-coverage.md](stage-2-coverage.md) | Fully functional (source-supported) |
| 3. Prevention and obligations | [stage-3-prevention-obligations.md](stage-3-prevention-obligations.md) | Fully functional (source-supported) |
| 4. Incident response | [stage-4-incident-response.md](stage-4-incident-response.md) | Partially functional (Low observability) |
| 5. Claims and aid | [stage-5-claims-aid.md](stage-5-claims-aid.md) | Fully functional (source-supported) |
| 6. Settlement and solvency | [stage-6-settlement-solvency.md](stage-6-settlement-solvency.md) | Fully functional (source-supported) |
| 7. Outcome and repeatability | [stage-7-outcome-repeatability.md](stage-7-outcome-repeatability.md) | Not verifiable (no runtime) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)  
Verification: [verification.md](verification.md)

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |

## Enhancement pass

Verdict: `Partially functional -> Partially functional`. Counts: confirmed 1 (F16-A),
corrected 0, invalidated 0, new 0. Runtime not re-probed. The F16-A alert fix stands;
its optional `get_incident_status` part is already implemented. See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).
