# Stage 2 — Build and capital

## Question

Does `buildProcessingLine` charge 4,500,000¢ from state, create a NAV-bearing
structure with an idempotence guard, and leave state untouched when it fails?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `build_processing_line` (`tools/registry/value-added-processing.ts:94`), order 144.2 | source-verified | single entry, `domain: field_work`, `phase: 'M/A/E'` |
| Schema | generated fallback schema (`input-schema-fallbacks.ts`) | source-verified | admits `kind` and `lineKind`; reads via `stringArgAny(input, 'kind', 'lineKind')` |
| Availability | `availableToolsForState` (`registry.ts:1092`) | source-verified | no predicate; reachable in M/A/E |
| Kind validation | `isProcessingLineId` (`value-added-processing.ts:553`) | source-verified | `UNKNOWN_PRODUCT` before any mutation |
| Idempotence guard | `lines.some(line => line.kind === kind)` (`:795`) | source-verified | `ALREADY_INSTALLED` before the ledger posting |
| Six-line cap | `lines.length >= MAX_PROCESSING_LINES` (`:799`) | source-verified | `RECORD_CAP_EXCEEDED` before the ledger posting |
| Cash guard | `state.finance.cashCents < profile.capitalCents` (`:802`) | source-verified | `INSUFFICIENT_FUNDS` before the ledger posting |
| Id allocation | high-water scan + `lineHighWater` (`:806-813`) | source-verified | `VAL-<kind>-<year>-<day>-<sequence>`; ids never reused after decommission |
| Ledger | `postLedgerEntry` (`:814-830`) | source-verified | `structures` debit 4,500,000 / `cash` credit 4,500,000 |
| NAV structure | `structures: [...state.structures, structure]` (`:832-840`) | source-verified | `{ id, name, capacity: 180, capacityUnit: 'kg/day', condition: 100, resaleValueCents: 4_500_000 }` |
| NAV settlement | `computeNav` / `collectRawSums` (`scoring.ts:1141`, `:884`) | source-verified | structure value counted once in `structures`; no value-added-only NAV bucket |
| Failure rollback | all failure returns precede the ledger call (`:787-803`) | source-verified | no ledger, cash, structure or line mutation on any refusal |
| Decommission | `decommission_processing_line` (`tools/.../value-added-processing.ts:372`), `decommissionProcessingLine` (`:893`) | source-verified | refuses with `PRECONDITION_FAILED` while live batches exist; retains the structure row (salvage via `sell_structure`) |
| Structure-sale guard | `valueAddedLineForStructure` (`:572`) used by `tools/registry/structures.ts:86` | source-verified | a live butter line blocks the structure sale until decommissioned |

## Trace

- **Handler** (`value-added-processing.ts:94`): validates `kind`, calls
  `buildProcessingLine(state, kind, state.clock)`, forwards `{ id, costCents }` on
  success and the engine code on failure (state returned unchanged).
- **Engine** (`value-added-processing.ts:785`): guard order is
  `UNKNOWN_PRODUCT` → `ALREADY_INSTALLED` → `RECORD_CAP_EXCEEDED` →
  `INSUFFICIENT_FUNDS` → post ledger → append structure → append line.
- **Scheduler/Night**: synchronous mutation, no work order; the structure takes the
  ordinary condition/wear path and is priced by `computeNav` at full resale
  (`structureNavBasisCents`).
- **Settlement / NAV**: cash falls 4,500,000¢, the `structures` bucket holds
  4,500,000¢, so NAV (holding basis) is unchanged at build; forced basis halves it
  via `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5`.
- **Recovery**: a refused build returns a stable code and leaves state identical;
  the caller can raise cash or decommission a line and retry.

## Status

- **Outcome: fully functional (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- No open issues found for this stage.
