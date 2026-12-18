# Pivot × water-right × field seam — audit

Prompt: `prompts/plan-prompt/water-07-pivot-irrigation-field-seam.md`. Re-run against current source on 2026-12-18.

## Scope

One narrow two-entity interaction: before any irrigation pass writes persisted soil water or energy cash, a serviced machine (pivot), a legal water right and field soil water must agree. Source-first audit through the public tool surface; no runtime probe was authorized or performed.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — machine service, the state-derived feasibility gate, the read-only budget view, zone settlement and the single settlement writer all exist and are wired; three Medium caveats remain (a gate commits normalized water state, settlement does not re-check the right's acreage, and the pivot has no NAV of its own) plus one Low schema drift. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe; source-derived arithmetic cannot prove a 365-day run reaches a profitable terminal state. |

A source-only audit may establish a defect or an impossibility but must not claim runtime success. No `bun test`, check chain, CI gate or live model provider was run.

## Persona record

- Seed: `1` (fixed, recorded; no seed-1 profitability is assumed).
- Ruleset: default / `standard`.
- Opening scenario: canonical `buildStartingState` (field `F-001`, 40 ac, parcel `home_place_40` with `home_yard` feature → `parcelSupportsIrrigation` true; `FarmState.water` undefined at opening).
- Horizon: 365 days, four phases.
- Evidence for every claim below is **source-verified** against current files. Runtime behavior was **not re-probed** (no operator authorization for a dispatcher probe).

## Documents

- [stage-1-machine-authority.md](stage-1-machine-authority.md)
- [stage-2-feasibility-gates.md](stage-2-feasibility-gates.md)
- [stage-3-view-versus-writer.md](stage-3-view-versus-writer.md)
- [stage-4-zone-settlement.md](stage-4-zone-settlement.md)
- [stage-5-recovery-and-nav.md](stage-5-recovery-and-nav.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Anchors (current source symbols)

`water-operations.ts#servicePivot` · `water-rights.ts#pivotUniformityFactor` · `#checkIrrigationFeasibility` · `#fieldWaterBudgetView` · `#applyIrrigateCompletion` · `variable-irrigation.ts#settleVariableIrrigation` · `field-work-irrigation-gates.ts#assertIrrigationOrderGates` · `water-operations.ts#applyReplantFieldCompletion` · `scoring.ts#waterRightCapitalCents`

Prior-report line numbers were stale; all symbols above were re-located by name in current source.
