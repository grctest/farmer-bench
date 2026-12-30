# Stage 2 — Establishment and block creation

## Scope

Trace `establishBlock` from the dispatch boundary to persisted state: empty field,
valid training system, cash ≥ `acres × establishmentCostCentsPerAcre`, a
`perennialBlock` with `establishedYearIndex`, `establishedDay`,
`cropLoadPct = targetCropLoadPct` and empty yield history, plus a structure
`PERENNIAL-<fieldId>` at condition 100 with resale
`perennialBlockValueCents`. Verify the `equipment`/`cash` ledger posts once and
that a failed establishment mutates nothing.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| Non-empty field (cropStand, pond, enterprise, energy, existing block) refused | pass | source-verified | `perennial-blocks.ts#establishBlock` (397-470) → `PRECONDITION_FAILED` / `FIELD_OCCUPIED` / `UNKNOWN_FIELD` |
| Same-year re-establishment after harvest/removal refused | pass | source-verified | `establishBlock` lines 418-424 reads `field.lastPerennialHarvestYearIndex` / `lastPerennialRemovalYearIndex` |
| Invalid crop / training system refused | pass | source-verified | `establishBlock` line 411 (`UNKNOWN_PRODUCT`); registry line 210 repeats it |
| Cash < cost refused, no mutation | pass | source-verified | `establishBlock` line 464 `INSUFFICIENT_FUNDS`, returns `{ ok:false }` before any state copy |
| Cost = `acres × establishmentCostCentsPerAcre × costFactor` | pass | source-verified | `perennialBlockValueCents` (278-292) |
| Block fields set: establishedYearIndex, establishedDay, cropLoadPct = target, yieldHistory [] | pass | source-verified | `establishBlock` lines 471-486 |
| Structure `PERENNIAL-<fieldId>` condition 100, resale = block value | pass | source-verified | `establishBlock` lines 487-496, `blockStructureId` (273) |
| Ledger posts once: debit equipment / credit cash | pass | source-verified | `establishBlock` lines 497-504 `postLedgerEntry` |
| Handler returns the original state on every rejection | pass | source-verified | `tools/registry/perennial-blocks.ts:220-234` `result.ok ? … : { state, code: result.code, … }` |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | `establish_perennial_block` (`tools/registry/perennial-blocks.ts:144-240`): phase `M/A/E`, domain `field_work`, `additionalProperties:false`, required alternatives for `fieldId|field_id`, `cropId|crop|crop_id`, `trainingSystem|training_system`; alias normalisation in `tools/registry.ts:603-607`. |
| Registration | `perennialBlockToolEntries` → `TOOL_REGISTRY` (order 146.6); single entry, no placeholder, `agentSafe` default true. |
| Availability predicate | phase `M/A/E` only; no `available()`/`prerequisite`; owner-hour gate applies (`perennialCapacityGate`, registry line 44) using `PERENNIAL_OWNER_HOURS.establish = 4` against `OWNER_OPERATOR_BANDS.maxHoursPerDay` when the wellbeing seam exists. |
| Handler | reads args with `stringArgAny`, validates `isPerennialCropId`/`isTrainingSystem`, gates owner hours, calls `establishBlock`, then `chargePerennialHours(…,'establish')`. |
| Engine mutation | `perennial-blocks.ts#establishBlock`: field copy with `perennialBlock`, `structures` append, ledger post, `finance.cashCents = accountBalanceCents(ledger,'cash')`. |
| Scheduler / Night | None; synchronous paid action. Night structure wear (`finance/structure-wear-night.ts:19-39`) starts at day % 30 === 0 and is the only subsequent writer of the structure's condition/resale. |
| Persisted state + invariants | `PerennialBlockState` (fields), `StructureState` (`PERENNIAL-<fieldId>`), ledger lines, `finance.cashCents`; `invariants-extra.ts:582-600` validates cropId/trainingSystem/day/cropLoadPct/yieldHistory; the ledger is validated by the foundation invariants. |
| Observation / alert | Field view exposes `perennialBlock` immediately (`observe-alerts.ts:4372`), `get_perennial_status` lists the new block (registry `:639`), `perennialBlockAlerts` begins the prune/thin countdown (stage 10). |
| Ledger / NAV settlement | Debit `equipment`, credit `cash`, exactly once; the new structure enters `computeNav`'s `structures` bucket at its full recorded resale (`scoring.ts:885-895`, `454-478`). |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`; `src/farmbench/tools/registry/perennial-blocks.ts:144-240`. |
| Evidence class | source-verified |

## Rollback detail (source-verified)

Every rejection path in `establishBlock` returns `{ ok: false, code }` before any
copy of `state` is built, and the registry handler returns `{ state, code, data }`
where `state` is the untouched input. The only ledger `postLedgerEntry` call is
after all validations pass, so a refused establishment cannot post cash, a
structure or a block.

## Arithmetic (source-verified)

For a 1.0-acre `grape` block with `open_center`:

- `perennialBlockValueCents = max(1, round(1 × 2,200,000 × 1)) = 2,200,000 ¢`.
- A `pergola` establishment cost would be `round(2,200,000 × 1.18) = 2,596,000 ¢`.
- structure: `id: 'PERENNIAL-<fieldId>'`, `condition: 100`,
  `resaleValueCents: 2,200,000`, `capacity: round(acres)`.

## Verdict

**Fully functional** (source-verified; no runtime probe).

Findings: F-2 (invariant does not pin block ↔ structure pairing), F-4
(`perennialBlockView` declared return type omits returned fields).
