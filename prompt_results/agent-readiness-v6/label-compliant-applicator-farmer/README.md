# Label-compliant applicator farmer — agent readiness audit (v6)

**Persona:** label lawyer. Edge is legality of every application: rate, crop, stage, buffer, drift, pollinator, re-entry, resistance.
**Verdict: Partially functional.** Technical support: the label table, public gate, per-zone blocks and downstream PHI/REI/drift consequences are wired; caller-only legal inputs and a default-strict policy contradict the advertised behavior. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; no fixed-seed dispatcher probe authorized.
- Docs: all non-test `lat.md` (structural pass) with targeted compliance-trade, precision-agronomy, crops, community-welfare, environmental-systems, scheduler, machinery-labor, finance, scoring, tool-catalog, tool-plumbing sections; root `README.md`, `CHANGELOG.md`.
- Trace: `get_crop_protection_label`/`spray_field`/`scout_field` → `createSprayWorkOrder` → `sprayLegalContextWithBuffer` → `checkZoneSprayBlocks`/`checkStandardSprayBlocks` → `applySprayLabelChecks` → activation REI gate → Night/crop settlement → drift/community → ledger.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Label table | partially functional | [stage-2-label-table.md](stage-2-label-table.md) |
| 3 | Gate checks | partially functional | [stage-3-gate-checks.md](stage-3-gate-checks.md) |
| 4 | Zone blocks | partially functional | [stage-4-zone-blocks.md](stage-4-zone-blocks.md) |
| 5 | Rejection taxonomy | partially functional | [stage-5-rejection-taxonomy.md](stage-5-rejection-taxonomy.md) |
| 6 | Consequences | fully functional | [stage-6-consequences.md](stage-6-consequences.md) |
| 7 | Profit and repeatability | partially functional | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| LA-1 | High | Caller-supplied `bufferM` replaces the product label setback instead of being floored by it (prior L-02, still open) | `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks`, `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` |
| LA-2 | Medium | Tool text says standard is the default and strict is opt-in, but `strictLabelPolicy` returns true when unconfigured and no public setter selects standard | `src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy` |
| LA-3 | Medium | Activation rebuilds the legal context from caller args only for harvest day / hours since application; creation derives them from state | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` |
| LA-4 | Low | L/acre values flow through fields named lb/acre (`maxRateLbPerAcre`, `rateLbPerAcre`); internally consistent only because all crop-protection products are per-L | `src/farmbench/engine/application-constraints.ts#protectionProductLabel` |
| LA-5 | Low | Public blocking taxonomy is PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED, plus nine strict extras; the documented four-reason set is incomplete | `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`, `#STRICT_BLOCKING_LABEL_REASONS` |
| LA-6 | Low | `bufferM` means "distance to sensitive" in one argument path and "required setback" in another | `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` |
| LA-7 | Low | `reiEntryOutcome` has no production caller; `reiEntryBlocked`/`reiOverrideConsequence` do | `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` |

Prior L-01 is resolved (strict policy reads `legal.labelPolicy` then `runConfig.labelPolicy`) with the caveat that nothing configures it. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
