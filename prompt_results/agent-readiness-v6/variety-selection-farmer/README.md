# Variety-selection farmer - readiness audit

Persona: a seed-variety matcher whose edge is fit - ranking varieties against field stress and market destination, ordering seed with refuge compliance, and planting matched genetics without saved-trait violations.
Prompt: `prompts/scenario-prompts/56-variety-selection-farmer.md`.

## Fixed setup record

- Seed: `1`. Ruleset: `realism_v1` (the only ruleset).
- Opening: canonical `standard` opening; crop/field domains active.
- Horizon: 365 days / 1,460 ticks.
- No runtime probe was authorized or run. Runtime behavior is **not re-probed**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The planting chain is real: the ranking tool exists and applies soil class when a field is named, ordering validates crop/variety compatibility and persists variety identity on the seed lot, planting clamps the GDD target to the catalog band and applies variety yield/tolerance traits to the stand, and the seed lot's variety must match the requested one. The weak links are decision support and stewardship evidence: the ranking consumes only soil class (not the other persisted stress reads) and no destination price, and refuge compliance ultimately rests on the caller's own attestation persisted on the seed lot rather than measured planted refuge.
- Economic result: **not established**. No fixed-seed 365-day run was executed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Ranking | [stage-2-ranking.md](stage-2-ranking.md) | Partially functional - soil class only, no destination |
| 3 Ordering | [stage-3-ordering.md](stage-3-ordering.md) | Functional with dead stock paths |
| 4 Planting | [stage-4-planting.md](stage-4-planting.md) | Functional - auto-bind present |
| 5 Stewardship | [stage-5-stewardship.md](stage-5-stewardship.md) | Partially functional - attestation-based refuge |
| 6 Soil interaction | [stage-6-soil.md](stage-6-soil.md) | Functional (source-verified) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - **Critical 0, High 0, Medium 2, Low 3**.
Method: [verification.md](verification.md).
