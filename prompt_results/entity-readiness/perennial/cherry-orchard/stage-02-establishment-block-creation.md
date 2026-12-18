# Stage 2 — Establishment and block creation

**Result: partially functional (PC-03). Gates:** Exposed ✓ · Reachable ✓ ·
Executed ✓ · Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓;
the "empty field" precondition is incomplete because pending work orders are not
inspected (Medium finding PC-03).

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| Tool exposed once with aliases | `establish_perennial_block` at `tools/registry/perennial-blocks.ts#perennialBlockToolEntries` order 146.6; schema properties `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run`; `allOf`/`anyOf` required groups; `tools/registry.ts#REQUIRED_TOOL_ARGS` line 588 | source-verified | pass |
| Capacity and handler path | `perennialCapacityGate` (owner hours) then `establishBlock`; success charges hours, failure returns original state | source-verified | pass |
| Valid crop, training system, empty field, cash | `perennial-blocks.ts#establishBlock` lines 405–438: unknown field, unknown product/system, existing block, same-year harvest/removal, `FIELD_OCCUPIED` (fish pond / cropStand / enterpriseUse / energyUse), cash ≥ `perennialBlockValueCents` | source-verified | pass with PC-03 (pending work orders not checked) |
| Block fields written | `perennialBlock: { cropId, trainingSystem, establishedYearIndex, establishedDay, cropLoadPct: targetCropLoadPct, yieldHistory: [] }` plus optional successor disease stamp (lines 449–465) | source-verified | pass |
| Structure at condition 100 | `blockAsset = { id: 'PERENNIAL-<fieldId>', condition: 100, resaleValueCents: perennialBlockValueCents(...) }` appended to `state.structures` (480–494) | source-verified | pass |
| Ledger posts once and cash mirrors it | `postLedgerEntry` debit `equipment` / credit `cash`; `finance.cashCents = accountBalanceCents(ledger, 'cash')` (467–498) | source-verified | pass |
| Failed establishment rolls back | every failure returns `{ ok: false, ... }` with no replacement state; handler echoes the original `state` | source-verified | pass |
| Persistence | `state/invariants-extra.ts:530-546` validates block identity/day/load/history; structure participates in `computeNav` | source-verified | pass |

## Complete trace

- **Public tool / exact schema:** `establish_perennial_block`, domain
  `field_work`, action `establish_perennial_block`, phase `M/A/E`, description
  names cherry among admissible crops. Hand-written closed schema with
  `additionalProperties: false`; `allOf` groups require one of
  `fieldId|field_id`, one of `cropId|crop|crop_id`, one of
  `trainingSystem|training_system`. `crop_id` is an admitted alias (CH-F4
  resolved).
- **Registration and availability:** single entry at order 146.6 in
  `perennialBlockToolEntries`; no `available`/`prerequisite`, no placeholder;
  admitted by `providerVisibleTools` and exported by `exportToolSchemas`.
- **Handler:** `tools/registry/perennial-blocks.ts` establish invoke resolves
  aliases via `stringArgAny`, rejects unknown crop/system with `UNKNOWN_PRODUCT`
  (echoing valid kinds), applies `perennialCapacityGate(state, 'establish')`,
  calls `establishBlock`, and on success calls `chargePerennialHours`.
- **Engine mutation:** `establishBlock` creates a new fields array with the
  `perennialBlock` record, appends the `PERENNIAL-<field>` structure, posts one
  balanced ledger entry, and recomputes `finance.cashCents` from the ledger.
  The optional successor-disease stamp uses `orchardReplantSuccessorPressure`
  on `fieldHistory`; a clean field stays neutral.
- **Scheduler / Night caller:** none — synchronous tool mutation; no work order
  is created for establishment. Nightly structure wear later changes the
  structure's condition/resale basis (stage 9).
- **Persisted state and invariants:** `field.perennialBlock`,
  `state.structures[PERENNIAL-<fieldId>]`, `state.ledger`, `state.finance.cashCents`,
  `field.fieldHistory` (on a diseased successor); validated by
  `invariants-extra.ts#assertCropAnimalCareState` and the structure checks.
- **Observation / alert:** `get_perennial_status` reports `establishmentCostCents`
  and a `paybackBeyondHorizon` warning; `buildObservation` publishes the block
  view via `observe-alerts.ts:3904`.
- **Ledger / NAV settlement:** one `equipment`/`cash` posting; NAV sees the
  structure through `scoring.ts#computeNav` `structures` bucket (stage 9).
- **Exact source symbols:** `perennial-blocks.ts#establishBlock`,
  `#perennialBlockValueCents`, `#blockStructureId`,
  `#orchardReplantSuccessorPressure`; `tools/registry/perennial-blocks.ts`
  establish invoke; `tools/registry.ts#REQUIRED_TOOL_ARGS`.

## Finding PC-03 (Medium) — occupancy guard omits pending work orders

`establishBlock` checks `cropStand`, fish pond, `enterpriseUse` and `energyUse`
but not `state.workOrders`. `applyPlantCompletion` (`crop-completion.ts:798-804`)
refuses only an existing `cropStand`. A `plant_field` order created before the
block can therefore settle a crop stand onto the cherry block field. See
[findings-and-fixes.md](findings-and-fixes.md) for the exact fix and regression
scenarios. This is a source-verified guard gap; the exact dispatcher sequence
was not runtime-probed.
