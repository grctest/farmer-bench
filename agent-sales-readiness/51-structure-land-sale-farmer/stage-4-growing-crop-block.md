# Stage 4 — Growing-crop block

The persona must confirm that a parcel under a growing crop is rejected explicitly, not silently. **It is**: `sell_land` returns a `PRECONDITION_FAILED` result with a human-readable reason before any price or ledger work. The block keys off the presence of a `cropStand`, and because harvest, cover termination, `terminate_crop` and failed-stand clearing all remove the stand, it is a temporal gate rather than a permanent dead end — with a caveat for perennial/failed stands that persist until a work order completes.

## What works

- The block is at `src/farmbench/tools/registry/leases.ts:322-332`: `state.fields.some(field => field.parcelId === parcelId && field.cropStand !== undefined)` returns `{ code: 'PRECONDITION_FAILED', data: { parcelId, reason: 'a crop stand is growing on the parcel' } }`. It runs before price parsing (`:333`) and before any ledger post (`:367`), so no partial state is written.
- `PRECONDITION_FAILED` is a recognized tool result code — the canonical code vocabulary is `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` and status mapping is `toolStatusForCode` (`registry-types.ts`); [[lat.md/tool-domains#Result codes]]. An agent sees a `rejected`-class status rather than a silent no-op.
- The predicate is consistent with another consumer: CRP breach detection uses the same `field.cropStand !== undefined` test (`src/farmbench/engine/finance/transfers-night.ts:237-239`).
- Harvest genuinely clears the stand: `const { cropStand: _cropStand, ...harvestedField } = field` at `src/farmbench/engine/crop-completion.ts:1211-1216`; cover termination clears it at `:774-778`; `terminate_crop` completion clears it at `:1346-1356`.

## What is broken or missing for an AI agent

- **F-05 — the block is `cropStand !== undefined`, not a growth-stage check.** A failed stand left on the field also blocks the sale, and clearing it requires the `terminate_crop` **work order** (`src/farmbench/tools/registry/field-work.ts:394-400`), which stays `proposed` unless a machine and operator are supplied. An agent with no crew can be stuck with an unsellable parcel after a crop failure.
- **Perennial stands persist.** Replant-perennial settlement rewrites `cropStand` back to `stage: 'planted'` (`crop-completion.ts:1195-1206`), so a perennial parcel's stand is never cleared by harvest and can never pass the `sell_land` gate. This is an unpublished dead end for that land class.
- **No observation of the block.** `buildObservation` shows `crop.id`/`stage` per field (`observe.ts:1122-1129`) but emits no `saleBlockedReason` and no enabling tool for clearing the stand; the agent learns about the rejection only by calling the tool. [[lat.md/tools#Observations]]
- **`sell_land` removes `fields` on the parcel** (`leases.ts:406`), so any work orders still bound to those fields are not rebound — a follow-on seam after a successful sale.

## How to fix

- Narrow the predicate to a documented sellable-stage set (e.g. no stand, `failed`, or `harvested`) and reject only live growth stages; for `failed` stands, return a rejection carrying `enablingTool: 'terminate_crop'` and the exact arguments.
- Keep the work-order gate but make `terminate_crop` clear a failed stand immediately when no machine is needed, or publish a direct `clear_failed_stand` action so a solo agent is not blocked by crew availability.
- Surface `saleBlockedReason` and the enabling tool in both `get_observation` and `get_land_status`, and add a test asserting that a failed-stand parcel can be sold in one tool call after a `terminate_crop` completion.

## Evidence

Source-verified: `leases.ts:322-332,333,367,401-407`; `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`; `registry-types.ts#toolStatusForCode`; `transfers-night.ts:237-239`; `crop-completion.ts:774-778,1195-1206,1211-1216,1346-1356`; `field-work.ts:394-400`; `observe.ts:1122-1129`. Seed-1 probe was successful (see README) but the scripted year contains no `sell_land` call, so the block was verified from source rather than observed live. [[lat.md/crops#Yield and harvest]]
