# Stage 2 - What it actually does versus what it only records

**Claim under test:** a hire alone changes no crop or pest state; immediate use is rejected with `ENABLING_TOOL_REQUIRED`; the observation points at `spray_field`; and a booked window is fulfilled only by a real gated application.

## Verdict: Partially functional

The booked path is exactly the enabling-tool design. The immediate path is not: with a product and rate it applies the chemistry through the shared settlement while skipping the gated `spray_field` checks (`SP-01`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Productless immediate hire refused | `src/farmbench/tools/registry/machinery/hire-contractor.ts:984-1010` (`ENABLING_TOOL_REQUIRED`, `enablingTool: 'spray_field'`) | source-verified | Pass |
| Refusal notice attached | `src/farmbench/tools/registry/machinery/hire-contractor.ts:1000-1010` via `withContractorRefusalNotice` `:72-95` | source-verified | Pass |
| Immediate with product applies chemistry | `src/farmbench/tools/registry/machinery/hire-contractor.ts:1011-1046` (`applySprayWorkOrder`) | source-verified | Applies |
| Same path enforces label/PHI/REI/buffer/pollinator/certification | `src/farmbench/tools/registry/machinery/hire-contractor.ts:984-1046` contains none of `checkStandardSprayBlocks`, `sprayLegalContextWithBuffer`, `applySprayLabelChecks`, certification gates | source-verified | Fail (`SP-01`) |
| `spray_field` does enforce them | `src/farmbench/tools/registry-work-orders.ts:2033-2105`; `src/farmbench/tools/registry/field-work.ts:369-464` | source-verified | Pass on the enabling path |
| Booked spray locks capacity only | `src/farmbench/tools/registry/machinery/hire-contractor.ts:633-665`; `effectKind: 'field_effect'` `:643` | source-verified | Pass - no crop write at booking |
| Booked settlement requires bound completed application | `src/farmbench/engine/coop-system.ts:771-782` (`boundSprayApplication`), `:1189-1201` | source-verified | Pass - ids and field must match |
| Booked settlement does not re-apply the spray | `src/farmbench/engine/coop-system.ts:851-856` | source-verified | Pass - no double dose |
| Paid hire can always reach an application | yes: `spray_field` is phase M/A/E and admitted with `bookingId` (`input-schema-fallbacks.json`, `spray_field` keys) | source-verified | Pass |
| Observation names `spray_field` | `src/farmbench/engine/observe-views.ts` recordedOnly/enabling mapping `:4758-4770`; alert map `src/farmbench/engine/observe-alerts.ts:3803` | source-verified | Pass for spraying |

## Trace

- **Public tool/action.** `hire_contractor { service: 'spraying' }` and `spray_field { fieldId, productId, rateLPerAcre, bookingId? }`.
- **Registration and availability.** Both phase `M/A/E`; hire gated by external labour.
- **Handler.** Immediate: synthetic `WO-CONTRACTOR-SPRAY` (`hire-contractor.ts:1017-1038`) to `applySprayWorkOrder` (`:1039-1045`). Booked: persisted item; `spray_field` creates the real order; Night settles only a bound completed order.
- **Engine mutation.** `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:852+`) consumes inventory, writes REI/plant-back, resistance, damage and efficacy.
- **Scheduler/Night caller.** `settleDueContractorBookings` (`src/farmbench/engine/coop-system.ts:967-1282`) from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:563-568`).
- **Persisted state and invariants.** Booking removed only after settlement or forfeiture; field state from the application.
- **Observation and alerts.** Enabling tool as above.
- **Ledger/NAV.** Immediate charge at `hire-contractor.ts:1088-1100`; booked at `coop-system.ts:1239-1251`.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `SP-01` (High): see [findings-and-fixes.md](findings-and-fixes.md).
