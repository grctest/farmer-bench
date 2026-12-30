# Stage 07 — Failure modes and recovery

## Scope

Enumerate insufficient inventory or cash, out-of-window application, wrong crop
or unit, caller-forged rate and duplicate application, and verify each rejection
is specific, non-destructive and recoverable.

## Failure-mode matrix

| Failure | Tool / code | Non-destructive? | Recovery path | Evidence class |
|---|---|---|---|---|
| Insufficient lime inventory | `apply_lime` → `INSUFFICIENT_INVENTORY` with `{productId, requestedTons, reservedTons, availableTons}` | yes, returns original state | `order_input` for `lime` (1-day lead) | source-verified |
| Insufficient cash | `order_input` → `INSUFFICIENT_FUNDS` `{requiredCents, availableCents}` (or `COD_REQUIRED`) | yes | borrow operating line / sell | source-verified |
| pH at/above ceiling | `apply_lime` → `LIME_AGRONOMIC_WINDOW_CLOSED` `{fieldId, ph, ceilingPh}` — code registered in `tool-codes.ts` | yes | no action needed (field is in band) | source-verified |
| Weather / trafficability | `createOperationWorkOrder` → `TRAFFICABILITY` / `LIGHTNING_WINDOW` / `SMOKE_RESTRICTED` with `enablingTool` | yes | wait / `manage_work_windows` / `install_tile` | source-verified |
| Missing or un-kitted spreader | `LIME_SPREADER_REQUIRED` with `enablingTool: buy_machine | configure_machine` | yes at creation | buy `lime_capable_spreader`, fit `lime_spreader_kit` | source-verified |
| Wrong product / unit | `apply_lime` → `VALIDATION_ERROR` requiring soil-amendment priced per ton | yes | pass `productId: 'lime'`; wrong unit rejected | source-verified |
| Rate out of bounds | `apply_lime` → `VALIDATION_ERROR` "rate must be within (0, 10] t/ac" | yes | pass a valid rate | source-verified |
| Unknown field / zone | `UNKNOWN_FIELD`, `UNKNOWN_ZONE` | yes | use persisted ids | source-verified |
| VRA duplicate zone | `variable_rate_apply` → `DUPLICATE_ZONE` | batch is validated before mutation | one entry per zone | source-verified |
| VRA pending soil grid | `SOIL_TEST_PENDING` with `enablingTool: get_soil_status` | yes | wait for result | source-verified |
| Duplicate application | Second `apply_lime` creates a second order | state unchanged on rejection; duplicate accepted | none (see below) | source-verified |
| Caller-forged rate | Manual rate is caller-chosen but bounded; VRA derives rate from zone pH and discards caller rate | yes | use correct rate or VRA | source-verified |
| Caller-forged price | `order_input` never reads a caller price | yes (but not echoed — L-09) | — | source-verified |
| Capability refusal after activation attempt | `IMPLEMENT_INCOMPATIBLE` — **order remains persisted and reserves inventory** | **no** — see L-05 | configure machine and activate, or cancel order manually | source-verified |
| Inventory underflow at completion | `applyLimeWorkOrder` throws `TypeError` if reserved quantity is missing | harness error if reservation is bypassed | prevented by `INSUFFICIENT_INVENTORY` reservation | source-verified |

## Duplicate / idempotency analysis

- There is no request id or duplicate guard on `apply_lime`; a replay creates a
  second work order (new `allocateWorkOrderId`). The shared reservation
  (`reservedInventoryQuantity`) prevents overdraw but not duplicate spend.
- After a successful liming the field pH is ≤ 6.8, so a second application has
  zero pH effect but still charges inventory (`body` inventory → `fertilizer`
  expense) and adds a sufficiency warning only (`pH >= 6.0`).
- `variable_rate_apply` (`src/farmbench/tools/registry/observability-variable-rate.ts`)
  does guard a batch against duplicate lime zones (`DUPLICATE_ZONE`).

## Specific non-destructive gates confirmed

- All purchase rejections return the unchanged `state` before the ledger or
  scheduled-array mutation (`src/farmbench/engine/input-market.ts#placeInputOrder`).
- `createLimeWorkOrder` returns unchanged state for every pre-booking refusal
  (product, rate, zone, inventory, spreader, pH ceiling).
- `LIME_AGRONOMIC_WINDOW_CLOSED` is registered (`tool-codes.ts` line 683 in
  `TOOL_RESULT_CODE_LITERALS`, line 959 in `DOMAIN_REJECTION_CODES`), so the
  dispatcher classifies it as a domain rejection, not a harness fault. This
  re-verifies and closes the prompt's historical L-8 caveat.

## Status

- Most rejections are specific and non-destructive; recovery paths exist.
- **Open defects**: L-05 (activation refusal leaves a reserving order),
  L-01 (a valid pH 6.8–7.0 application is accepted and moves pH the wrong way),
  duplicate spend with only advisory warning, and missing `enablingTool` on
  `INSUFFICIENT_INVENTORY` / order cash refusals (minor).
- Outcome: **partially functional** (`source-verified`).
- Runtime probe: not performed.
