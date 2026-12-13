# Controlled drainage outlet (infrastructure asset entity) — agentic readiness audit

**Prompt:** `prompts/plan-prompt/infra-12-controlled-drainage-outlet.md`
**Entity:** the controlled drainage outlet and its blocked state on one field.
**Evidence setup:** seed `42`, ruleset `realism_v1` (the only ruleset), opening scenario `standard` diversified farm, horizon 365 days (`yearIndex 0`, days 1–365).
**Evidence classes:** source-verified = read from current `src/`; committed-artifact = checked-in test (never re-executed); runtime-probed = none.
**Runtime:** **not re-probed.** No dispatcher probe was authorized, so no path success/failure and no yield comparison is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Outlet set/block are reachable through one tool family, require a drainage record, persist on the field, and feed real physics: blocked throttles the coefficient to 25%, controlled retention raises the soil-water threshold and cuts the coefficient, and the result reaches waterlogging quality (yield) and trafficability. Defect: the age-ramped retention shown in status and used by the soil path is not the retention used by `effectiveDrainageCoefficientMmPerDay`, which is frozen at the age-0 value (CD-M1). Two low-severity gaps: the exported `setDrainageBlocked` does not persist (only the tool wrapper does) and the outlet fields are not invariant-validated.
- **Economic result: Not verifiable.** Outlet actions are free; the economic question is the yield/leaching trade-off of retained water, and no fixed-seed controlled-vs-free comparison was executed (the prompt itself records this as F-D2).

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Identity and prerequisite | [stage-01-identity-prerequisite.md](stage-01-identity-prerequisite.md) | Functional |
| 2 Set outlet | [stage-02-set-outlet.md](stage-02-set-outlet.md) | Functional (CD-M1 cross-ref) |
| 3 Block | [stage-03-block.md](stage-03-block.md) | Functional via tool; engine helper no-op (CD-L1) |
| 4 Physics | [stage-04-physics.md](stage-04-physics.md) | Partially functional (CD-M1) |
| 5 Consequence | [stage-05-consequence.md](stage-05-consequence.md) | Partially functional (CD-M1); yield/trafficable paths live |

Method, queries and evidence-class summary: [verification.md](verification.md).
