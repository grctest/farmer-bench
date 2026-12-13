# Stage 02 - Establishment and block creation

Verdict: **Fully functional**. Establishment validates the field, charges the priced cost once, creates the NAV structure and rolls back cleanly on every rejection. One Low shared with the rejection-discoverability finding (L-08).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `establish_perennial_block` (`registry/perennial-blocks.ts:138-237`) declares a closed schema with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run`, and `allOf` required alternatives (`:147-199`). `dry_run` is wrapped by `withDryRun` (`tools/dry-run.ts:63-77`). |
| Reachable | pass | No prerequisite domain; phase `M/A/E`; owner-hour gate reads the optional `wellbeing` seam (`registry/perennial-blocks.ts:42-64`). |
| Executed | pass | Handler validates ids (`:209-219`), applies the capacity gate (`:220-221`), calls `establishBlock` (`:222-228`), and charges owner hours only on success (`:229-234`). |
| Effective | pass | `establishBlock` (`perennial-blocks.ts:399-510`) rejects `UNKNOWN_FIELD` (`:407-408`), `UNKNOWN_PRODUCT` (`:409-412`), an existing block (`:413-415`), a same-year harvest/removal re-establish (`:419-424`), an occupied field (`:425-435`) and `INSUFFICIENT_FUNDS` (`:436-439`), then writes block state, one ledger entry and one structure. |
| Observable | pass | Success data carries `fieldId`, `costCents`, `navAssetId` and optional successor disease pressure (`:501-508`); `get_perennial_status` reads the block and structure (`registry/perennial-blocks.ts:515-612`). |
| Settled | pass | Ledger posts `equipment` debit / `cash` credit once (`perennial-blocks.ts:468-480`); `finance.cashCents` is re-read from the ledger (`:496-499`); the structure is added once with `condition: 100` and `resaleValueCents: perennialBlockValueCents(...)` (`:481-488`). |
| Repeatable | pass | Rejections return before any mutation and the handler returns the original state; the same-year guards prevent a second establishment cycle on the same field until the next crop year. |

## Trace

- Tool: `establish_perennial_block` (`registry/perennial-blocks.ts:141`), order 146.6 (`:139`), domain `field_work`, action `establish_perennial_block`, phase `M/A/E` (`:142-144`).
- Schema: `inputSchema` (`:147-199`); `additionalProperties: false`; alias properties; required alternatives for field, crop, training system. `REQUIRED_TOOL_ARGS.establish_perennial_block` repeats the same groups (`tools/registry.ts:544-548`).
- Availability: `availableToolsForState` -> `toolsForPhase` -> `isToolAvailableInPhase` (`registry.ts:955-979`, `registry-types.ts:152-163`); no `available` or `prerequisite` predicate on this entry.
- Handler -> engine: `establishBlock` (`perennial-blocks.ts:399-510`).
- Cost authority: `perennialBlockValueCents` (`:280-293`) = `max(1, round(acres * establishmentCostCentsPerAcre * trainingCostFactor))`; `TRAINING_SYSTEM_FACTORS` (`:243-253`).
- Persisted state: `fields[index].perennialBlock` with `cropId`, `trainingSystem`, `establishedYearIndex`, `establishedDay`, `cropLoadPct = targetCropLoadPct`, `yieldHistory: []` (`:448-467`); optional successor disease stamp (`:443-446`, `:457-465`).
- Ledger: one `postLedgerEntry` (`:468-480`); no other posting in the path.
- NAV: `structures` gains `PERENNIAL-<fieldId>` (`blockStructureId`, `:275-277`, `:481-488`); `computeNav` sums structures (`scoring.ts:824-830`).
- Observation: block view (`perennial-blocks.ts:1528-1603`); status tool (`registry/perennial-blocks.ts:515-612`).
- Invariants: block shape validated by `invariants-extra.ts:513-529`; structure ids unique at `:197-203`.
- Failure/rollback: all rejections occur before the `fields`/`ledger`/`structures` construction; the registry returns the original `state` on failure (`registry/perennial-blocks.ts:234`).

## Findings

- **L-08** (Low): `PRECONDITION_FAILED` for an already-established block (`perennial-blocks.ts:413-415`) and for the same-year re-establish guard (`:419-424`) carries no reason or enabling tool. See `findings-and-fixes.md#L-08`.

## Not verified

- Runtime dispatcher success and the exact provider schema acceptance: **runtime not re-probed**. The establishment schema itself is hand-written and complete.
