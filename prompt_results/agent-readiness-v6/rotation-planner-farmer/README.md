# Agent readiness v6 — the rotation-planner farmer (prompt 89)

## Overall verdict

Partially functional.

### Technical support

Rotation history is written by field/zone completion and consumed by daily crop quality through `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor`. But `rotationAcceptance` never refuses a planting, `rotationDiversityIndex` has no settlement caller (only a scripted proxy lane), the live harvest call omits the continuous-corn rotation context, and `record_crop_plan` drops `amend`. No runtime probe was run.

### Economic viability

Not established. No diverse-versus-tight rotation A/B season is published; the committed reference is unprofitable on seeds 1–3. The v6 lane marks rotation diversity `proxy: true`.

## Scope

Prompt 89 stages 1–7; planned rotation discipline across fields and zones. Fertility, pest control, enterprise pivots and marketing are out of scope except where a rotation decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental audits were treated as leads only. Labels: **source-verified** (traced in current source), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 1 | 0 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | R-01: acceptance is not a gate. |
| 2 planning | [stage-2-planning.md](stage-2-planning.md) | Partially functional | R-04: per-field amend is dropped by the handler. |
| 3 acceptance | [stage-3-acceptance.md](stage-3-acceptance.md) | Partially functional | R-01: no planting gate; R-05: related pure helpers are unreachable. |
| 4 diversity | [stage-4-diversity.md](stage-4-diversity.md) | Partially functional | R-03: diversity is advisory/proxy by design. |
| 5 penalties | [stage-5-penalties.md](stage-5-penalties.md) | Partially functional | R-02: continuous-corn ceiling is unpriced on the live harvest path. |
| 6 amendment | [stage-6-amendment.md](stage-6-amendment.md) | Partially functional | R-04: per-field amendment is not exposed. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | R-02/R-03: unpriced ceiling and advisory diversity; no persona A/B. |

## Top open issues

- R-01 (High): `rotationAcceptance` is advisory and never refuses a planting
- R-02 (High): The live harvest path drops the continuous-corn ceiling context
- R-03 (Medium): Diversity is a readout with a scripted proxy consumer, not a settlement path
- R-04 (Medium): `record_crop_plan` does not forward `amend` or revision fields

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

