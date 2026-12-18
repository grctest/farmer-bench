# Stage 2: Construction — cash, lead and placement

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `build_structure` closed schema admits `structureKind: 'flower_cooler'`; extra keys echoed as ignored |
| Reachable | PASS | phase `M/A/E`, provider-visible, no hidden prerequisite |
| Executed | PASS | handler calls `buildFlowerCoolerStructure` → `postLedgerEntry` → `addInfrastructureAsset` |
| Effective | PASS | condition 100 structure, resale 500,000c, 2,400-bunch capacity, linked service asset |
| Observable and recoverable | PASS | insufficient cash / duplicate / unknown contractor codes with enabling tools |
| Settled and durable | PASS | one capital posting, cash recomputed from ledger, invariant hub validates |
| Repeatable and economical | PARTIAL | no lead time is published or applied; no field placement gate (FC3-BUILD-NO-PLACEMENT) |

## Trace

- **Exposed / registration:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` build branch at lines ~358–443; `inputSchema` requires `structureKind` and allows only `sqFt`, `capacityBu`, `contractorId`, with `additionalProperties: false`. For `flower_cooler`, all three extras are collected into `ignoredArgs`.
- **Reachability:** `src/farmbench/tools/registry.ts#availableToolsForState` admits `build_structure` in `M/A/E`; no availability predicate or domain prerequisite blocks it.
- **Handler and cash gate:** `structures.ts` lines ~389–411 checks `state.structures` for the fixed id `flower_cooler` → `DUPLICATE_STRUCTURE`, then `state.finance.cashCents < 400_000` → `INSUFFICIENT_CASH` with `enablingTool: 'borrow_operating_line'`, then calls `buildFlowerCoolerStructure(state, {id, clock})`. Rejections return the unchanged `state`.
- **Single debit:** `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure` (lines ~578–642) posts one balanced `structures` debit / `cash` credit of `FLOWER_COOLER_CAPITAL_CENTS` (400,000c) through `#postLedgerEntry`, recomputes `finance.cashCents` via `accountBalanceCents`, and appends the infrastructure asset with `conditionPct: 100`, `repairCostCents: 60_000`, due day from `#infrastructureDueDay` (150). `#addInfrastructureAsset` re-checks kind, duplicate id, asset cap and repair-cost bounds.
- **Produced state:** structure `id: 'flower_cooler'`, `capacity: 2_400`, `capacityUnit: 'bunch'`, `condition: 100`, `resaleValueCents = fullResaleValueCents = 500_000`, `bunchCapacity: 2_400`, `holdingTempC: 3.5`, `holdingRhPct: 92.5`, `infrastructureAssetId: 'flower_cooler_asset'`. Owner hours 24 are added to `wellbeing.workedHoursToday` by the handler.
- **Rollback:** duplicate id check occurs before the ledger write; `postLedgerEntry` itself rejects unbalanced postings (`src/farmbench/engine/ledger.ts#postLedgerEntry`). No path mints a free asset (source-verified).
- **Lead time:** `FLOWER_COOLER_BUILD_SPEC` publishes no lead-time field and the handler adds none; construction is synchronous. No published lead exists to apply.
- **Placement:** no `fieldId` argument is accepted; `#addInfrastructureAsset` is called without `fieldId`, so `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`/`infrastructureFieldGate` are never consulted for the cooler (FC3-BUILD-NO-PLACEMENT).
- **Invariants:** `assertInfrastructureState` and `assertStorageAssignments` run on the tick; structure-level setpoint fields are not validated (FC3-INVARIANT-GAP).

## Entity-specific checks

- Debit posted once: **yes** (source-verified).
- Condition 100 and resale/NAV basis: **yes** (source-verified).
- Failed/duplicate build rolls back: **yes** (source-verified; pre-write guards).
- Suitable non-blocked field required: **no** (FC3-BUILD-NO-PLACEMENT, Low).

## Findings

- FC3-BUILD-NO-PLACEMENT (Low), FC3-INVARIANT-GAP (Low), FC3-NAV-DOUBLE-COUNT (High, stage 11). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
