# Stage 02 - Establishment and block creation

Verdict: **Fully functional**. Establishment validates, charges once, creates the NAV structure and rolls back on every rejection. One Low shared with rejection discoverability (L-08).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `establish_perennial_block` (`registry/perennial-blocks.ts:138-237`) declares a closed schema with field/crop/training aliases, `dry_run` and `allOf` required alternatives (`:147-199`); dry-run wrapped by `tools/dry-run.ts:63-77`. |
| Reachable | pass | No prerequisite; phase `M/A/E`; owner-hour gate reads the optional `wellbeing` seam (`registry/perennial-blocks.ts:42-64`). |
| Executed | pass | Handler validates ids (`:209-219`), gates hours (`:220-221`), calls `establishBlock` (`:222-228`), charges hours on success (`:229-234`). |
| Effective | pass | `establishBlock` (`perennial-blocks.ts:399-510`) rejects unknown field/product, existing block, same-year re-establish, occupied field and insufficient funds (`:407-439`), then writes block, ledger and structure. |
| Observable | pass | Success data `fieldId`, `costCents`, `navAssetId`, optional successor pressure (`:501-508`); status tool (`registry/perennial-blocks.ts:515-612`). |
| Settled | pass | One `equipment` debit / `cash` credit (`perennial-blocks.ts:468-480`); cash re-read (`:496-499`); one structure at condition 100 with resale = `perennialBlockValueCents` (`:481-488`). |
| Repeatable | pass | Rejections precede mutation; same-year guards prevent a second cycle. |

## Trace

- Tool/order/phase: `establish_perennial_block` (`registry/perennial-blocks.ts:141`), order 146.6 (`:139`), `M/A/E` (`:142-144`).
- Schema: `:147-199`; `REQUIRED_TOOL_ARGS.establish_perennial_block` (`tools/registry.ts:544-548`).
- Availability: `availableToolsForState` (`registry.ts:955-979`), phase gate (`registry-types.ts:152-163`); no per-entry predicate.
- Engine: `establishBlock` (`perennial-blocks.ts:399-510`).
- Cost: `perennialBlockValueCents` (`:280-293`) with training cost factor (`:243-253`, `:286`).
- Persisted block: `:448-467` (crop, training, established year/day, target load, empty history, optional disease).
- Ledger: `:468-480`; structure: `blockStructureId` (`:275-277`) at `:481-488`.
- NAV: structures bucket (`scoring.ts:824-830`).
- Invariants: block shape (`invariants-extra.ts:513-529`); unique structure ids (`:197-203`).
- Rollback: registry returns the original `state` on failure (`registry/perennial-blocks.ts:234`).

## Findings

- **L-08** (Low): bare `PRECONDITION_FAILED` for an existing block and the same-year guard (`perennial-blocks.ts:413-424`). See `findings-and-fixes.md#L-08`.

## Not verified

- Runtime dispatcher success: **runtime not re-probed**.
