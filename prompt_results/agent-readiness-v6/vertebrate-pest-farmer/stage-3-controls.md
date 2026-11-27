# Stage 3: Controls — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Discovering species targets, crop coverage, cost and efficacy for exclusion, netting, repellent and rodent profiles before installation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Catalogue authority | `WILDLIFE_CONTROLS` and `WILDLIFE_PROFILES` define ids, targets, cost/acre, efficacy, persistence and habituation | source-verified |
| Public projection | `buildObservation` publishes `wildlife.controls` from the same authority with `enablingTool` | source-verified |
| Status projection | Installed controls expose `controlEfficacy` and an advisory decision | source-verified |
| Seeded stream | Pressure uses the isolated `wildlife` stream; draws depend on seed/day, not agent calls | source-verified |
| Compatibility | `isWildlifeControlId` rejects unknown ids before charge | source-verified |
| Invariants | `assertExpansionState` bounds wildlife controls/observations | source-verified |
| Ledger / NAV | Catalogue reads post nothing | source-verified |

## Positive path

An agent compares control targets and cost/efficacy/persistence in `buildObservation` before choosing one.

## Negative / guard path

An unknown id returns `UNKNOWN_PRODUCT` with state unchanged. The prior v6 gap (catalogue hidden) is **closed**; the status payback flag gap remains (**M-62-2**).

## Exact source citations

- src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS#WILDLIFE_PROFILES#wildlifeControlCatalogue#controlEfficacy
- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/state/invariants-extra.ts#assertExpansionState

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage beyond the advisory-label issue.
