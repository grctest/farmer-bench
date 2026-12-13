# Stage 2 - Ticket writing

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional as a booking surface; partially functional as a ticket
control.** `spray_field` accepts every documented ticket field and alias,
refuses malformed tickets, distinguishes `OK` from `QUEUED`, and binds a
qualified machine/operator or leaves an activatable proposal. It does not
require any ticket field, so a blank ticket is a legal ticket.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `spray_field` action `spray`, phase `M/A/E` | `field-work.ts:369-380`, `schemaWithExtraArgs` + zone scope | `fieldWorkToolEntries` | creates `spray_field` order | scheduler dispatch | `WorkOrderState.effectData` | warnings on non-legal cuts | order cost | `src/farmbench/tools/registry/field-work.ts:369` | source-verified |
| Exposed (aliases) | `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAcre` | `normalizeToolArgKeys` | `stringArgAny`, `numberArg` | - | - | - | - | - | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `registry-work-orders.ts:1822-1824` | source-verified |
| Exposed (ticket) | `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` | extraction accepts snake/camel and inner aliases | `extractSprayTicketFields` | ticket fields spread into `effectData` | - | `effectData` fields | `ignoredArgs` not used here | - | `src/farmbench/engine/spray-ticket-terms.ts:528-571`; `registry-work-orders.ts:2137` | source-verified |
| Executed | malformed ticket | - | - | none | - | - | `VALIDATION_ERROR` with `field`/`reason` | - | `spray-ticket-terms.ts:436-521` | source-verified |
| Executed | insufficient inventory | - | - | no order | - | - | `QUEUED`, `INSUFFICIENT_INVENTORY`, `enablingTool: order_input` | - | `registry-work-orders.ts:1990-2012` | source-verified |
| Executed | sufficient inventory | - | - | order created | `maybeActivateCropWorkOrder(requireRunnable: true)` | order id from high-water sequence | `OK` or `QUEUED` | fuel/wear later | `registry-work-orders.ts:2138-2145`; `scheduler/work-orders.ts#allocateWorkOrderId` | source-verified |
| Reachable | activation | - | - | `activateWorkOrder` | certification gate | bound machine/operator | `activate_work_order` hint | - | `src/farmbench/engine/scheduler/index.ts:195,201,253`; `registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Effective | ticket policy | `ticketPolicy`/`strictPolicy`/`strict` | `strictPolicyFromInput` | stores `strictTicketPolicy` | scheduler reads it | order seam | - | - | `registry-work-orders.ts:127-164` | source-verified |

## Trace

- The entry is a single registration at order 15 in the `field_work`
  domain with action `spray` and phase `M/A/E`
  (`field-work.ts:369-372`). Its description publishes the ticket field
  set, the setup bounds and the label-mode rule, so an agent can discover
  the surface without hidden arguments.
- Argument normalization mirrors snake_case ids to camelCase before the
  handler (`normalizeToolArgKeys`, applied in `invokeToolCore`); the
  handler itself reads both spellings for field, product, rate, buffer,
  stop rule and read-back (`registry-work-orders.ts:1822-1824`;
  `spray-ticket-terms.ts:528-571`).
- Malformed tickets are refused before any order exists: a non-object stop
  rule, non-finite or negative cutoffs, a non-finite or negative buffer, a
  read-back that is neither boolean nor an object with a boolean
  `confirmed`, a non-day `day`, all return `VALIDATION_ERROR` with the
  offending field (`spray-ticket-terms.ts:415-521`).
- Inventory is checked as `rate x acres` against matching `L` lots; a
  shortfall returns `QUEUED` with `missingL` and `order_input` as the
  enabling tool and creates nothing (`registry-work-orders.ts:1990-2012`).
  With enough stock, `createOperationWorkOrder` builds the order and
  `maybeActivateCropWorkOrder` with `requireRunnable: true` binds a
  runnable machine and operator or leaves a visible proposal
  (`registry-work-orders.ts:2138-2145`).
- Operator certification is enforced at activation, not creation:
  `SPRAY_REQUIRED_CERTIFICATION = 'sprayer_applicator'`,
  `WPS_REQUIRED_CERTIFICATION = 'wps_handler'`, specialty `spray_hand`
  (`scheduler/index.ts:195,201,253`); `activateOperationWorkOrder` re-derives
  capacity and machine capability before `activateWorkOrder`.

## Findings

- **SP-01 (High).** No ticket field is required. A call with only
  `product_id` and `rate_l_ac` creates and runs an order; completeness is
  inspected only under `ticketPolicy: strict`
  (`registry-work-orders.ts:1920-1949`). The tool description calls these
  "optional ticket" fields, which is honest, but it means the persona's
  core artifact - a complete ticket - has no default enforcement.
- **SP-04 lead (Medium).** `bufferM` is accepted up to any finite
  non-negative number and later replaces the label buffer in drift geometry;
  see stage 4.
- **SP-05 lead (Low).** `readBack.day`/`operatorId` are parsed and stored
  but not compared to anything.
