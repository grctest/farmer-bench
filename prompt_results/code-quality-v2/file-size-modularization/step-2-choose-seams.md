# Step 2 — Choose seams

Splits must follow existing domain/phase/group boundaries, not arbitrary line cuts (`lat.md/architecture.md#Module layers`, `lat.md/design-decisions.md#Cycle-free module graph`).

## Candidate seams (source-verified)

| File | Seam | Evidence |
|---|---|---|
| `engine/observe-views.ts` (3,467) | slice modules + tail module | `buildSalesObservationSlices` at :601 and `buildObservationTail` at :2727 are distinct exported/near-exported blocks with their own derivation order and conditional spreads; `lat.md/navigation.md` treats observation as a read-only layer over settled state. |
| `tools/registry/machinery.ts` (3,119) | per-group registry files | 97 sibling per-group files already exist; handlers for `hire_contractor`, auction, configure and repair are separate tool domains. |
| `engine/crop-completion.ts` (2,823) | completion vs driver | `applyHarvestCompletion` at :1438 is one contract; the surrounding helpers cover other completion kinds — split completion rules into `crop-completion-harvest.ts` and keep the dispatcher in the original module. |
| `engine/observe.ts` (2,767) | assembly vs alert/derivation slices | `buildObservation` at :2280 sorts via `compareCodeUnits` (`design-decisions#Hash order`); `engine/observe-alerts.ts`, `engine/observe-views.ts` already exist as sibling slices. |
| `tools/livestock/registry-livestock.ts` (2,513) | per-group livestock registry files | `tools/livestock/` already has `registry-apiary.ts`, `registry-livestock-sales.ts`, `registry-livestock-husbandry.ts`, etc. |
| `tools/registry/storage.ts` (2,400) | action handlers | `invoke` (:1512) has separate `prep_bin`, `enter_bin`, `dry_batch`, `aerate`, `move` and `estimate` branches with distinct result-code sets. |
| `engine/scheduler/index.ts` (2,250) | per-stage modules | `engine/scheduler/` already has `capacity.ts`, `carry-over.ts`, `machine-capability.ts`, `work-orders.ts`, `zone-commit.ts`. |

## Shared primitives rule

Anything used by more than one split module goes to an existing leaf (`engine/lease-shared.ts`, `engine/livestock-constants.ts`, `engine/compliance-constants.ts`, `engine/system-seed.ts#systemSeed`, `tools/registry/info-common.ts`) or a new dependency-free helper. Do **not** move a shared primitive into a higher layer: `scripts/check-architecture.ts#LAYER_ORDER` is `core < catalog < engine < {tools, runner} < {providers, season} < cli/public`, with persistence/validity as leaf-only consumers.

## Anti-seams (do not cut here)

- Do not split inside `CANONICAL_SYSTEM_ORDER` consumers or finance night settlement order — `lat.md/design-decisions.md#Hash order` / `#Comparability contracts`.
- Do not split a single tool's `invoke` body across files while keeping one registry entry unless the new helpers are module-private and the handler stays the single dispatch point.
- Do not move observation code into `engine` internals that would make engine import `observe` (the engine denylist in `scripts/check-architecture.ts:46-54` includes `observe`).
