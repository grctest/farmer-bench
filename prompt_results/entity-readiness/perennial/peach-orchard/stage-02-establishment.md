# Stage 02 - Establishment and block creation

Verdict: **Fully functional**. Establishment validates, charges once, creates the NAV structure and rolls back on every rejection. One Low shared with rejection discoverability (L-08).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `establish_perennial_block` (`registry/perennial-blocks.ts:138-237`) with a closed schema, aliases, `dry_run` and `allOf` alternatives (`:147-199`); dry-run wrapper `tools/dry-run.ts:63-77`. |
| Reachable | pass | No prerequisite; `M/A/E`; owner-hour gate (`registry/perennial-blocks.ts:42-64`). |
| Executed | pass | Handler validates ids (`:209-219`), gates hours (`:220-221`), calls `establishBlock` (`:222-228`), charges on success (`:229-234`). |
| Effective | pass | `establishBlock` (`perennial-blocks.ts:399-510`) rejects unknown field/product, existing block, same-year re-establish, occupied field and insufficient funds (`:407-439`), then writes block/ledger/structure. |
| Observable | pass | Success data (`:501-508`); status tool (`registry/perennial-blocks.ts:515-612`). |
| Settled | pass | One equipment/cash posting (`perennial-blocks.ts:468-480`); cash re-read (`:496-499`); one structure at condition 100 (`:481-488`). |
| Repeatable | pass | Rejections precede mutation; same-year guards. |

## Trace

- Tool/order/phase: `establish_perennial_block` (`registry/perennial-blocks.ts:141`), order 146.6 (`:139`), `M/A/E`.
- Schema: `:147-199`; `REQUIRED_TOOL_ARGS` (`tools/registry.ts:544-548`).
- Availability: `availableToolsForState` (`registry.ts:955-979`), phase (`registry-types.ts:152-163`).
- Engine: `establishBlock` (`perennial-blocks.ts:399-510`).
- Cost: `perennialBlockValueCents` (`:280-293`) with training cost factor (`:243-253`, `:286`); peach 1,500,000c/acre (`:157`).
- Persisted block: `:448-467`; ledger `:468-480`; structure `:275-277`, `:481-488`.
- NAV: `scoring.ts:824-830`.
- Invariants: `invariants-extra.ts:513-529`, `:197-203`.
- Rollback: original state returned (`registry/perennial-blocks.ts:234`).

## Findings

- **L-08** (Low): bare `PRECONDITION_FAILED` for an existing block and same-year guard (`perennial-blocks.ts:413-424`).

## Not verified

- Runtime dispatcher success: **runtime not re-probed**.
