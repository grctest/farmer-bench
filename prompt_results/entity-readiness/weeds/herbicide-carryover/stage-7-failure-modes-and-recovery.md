# Stage 7 — Failure modes and recovery

**Result: Partially functional (six enumerated paths are specific and mostly
non-destructive; the mechanical-tool legality path is destructive at settlement
— HC-03 — and the missing-implement hint is drifted — HC-06).**

## Rejection matrix

| Case | Gate (exact symbol) | Code / data | Non-destructive? | Recoverable? | Evidence class |
|---|---|---|---|---|---|
| Out-of-stage tool (spray growth stage) | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` via `createSprayWorkOrder`; stage check from `CROP_STAGE_LADDER`/`stageAllowed` in `application-constraints.ts` | `LABEL_VIOLATION` (work-order label checks default refusing set includes stage cut-offs in strict mode) | Yes — returns unchanged state before resource binding | Yes — wait for the legal stage | source-verified |
| Over-large weed for mechanical control | `application-constraints.ts#weedToolDecision` line 932 → `crop-operations.ts` line 1679 | `WEED_TOO_LARGE_FOR_MECHANICAL`; notice + seedbank spread + stand damage at lines 1751–1803 | **No** — books seedbank/stand damage | Yes — `spray_field` | source-verified (HC-03) |
| Non-row-crop hoe | `weedToolDecision` line 924 (`isRowCrop` / `ROW_CROP_IDS`) → same settlement path | `HOE_NON_ROW_CROP` + damage notice | **No** — same destructive settlement | Yes — weeder or spray | source-verified (HC-03) |
| Insufficient cash | Work-order reservation / capacity checks in `registry-work-orders.ts#createOperationWorkOrder` and scheduler; `INSUFFICIENT_FUNDS` seam with `enablingTool:'borrow_operating_line'` (line 2511 seam, winterisation caller) | `INSUFFICIENT_FUNDS` / `QUEUED` with recovery hint | Yes — no posting on refusal | Yes — borrow or wait | source-verified |
| Blocked label | `field-work.ts#spray_field` lines 403–460: drift (`sprayDriftDecision` → `DRIFT_RISK_EXCEEDED`, `get_drift_risk`), rate (`LABEL_RATE_EXCEEDED`), scouting (`ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`), resistance (`RESISTANCE_LIMIT`), duplicate (`DUPLICATE_SPRAY`), label cuts (`work-order-label-checks.ts`) | Specific codes + `enablingTool` on every refusal | Yes — `{state, code, data}` with untouched state | Yes — named enabling tool | source-verified |
| Duplicate application | `field-work.ts#spray_field` line 442 `duplicateSprayForField(workOrders, fieldId, productId, ordinal)` with `DUPLICATE_SPRAY_WINDOW_DAYS = 7` (`application-constraints.ts` line 1140) | `DUPLICATE_SPRAY`, enablingTool `spray_field` | Yes | Yes — wait out window or rotate product | source-verified |
| Carryover plant-back refusal (entity-specific) | `field-work.ts` lines 320–360 `carryoverPlantBackMet` | `PRECONDITION_FAILED` + `PLANT_BACK_RESIDUE`, `requiredDays`, `elapsedDays`, `carryover`, `enablingTool:'advance_one_day'` | Yes — state untouched | Yes — advance days | source-verified |

## Complete trace (representative paths)

- **Public tool / action & schema:** `spray_field` (field_work, order 15,
  M/A/E) accepts `product_id`, `rate_l_ac`, optional ticket/setup keys;
  `plant_field` (order 11, `'*'`) carries the carryover gate; `start_work_order`
  (scheduler, order 10, M/A/E) accepts `operation`, `tool`/`implement_id`.
- **Registration / availability:** `TOOL_REGISTRY` freezes names via
  `TOOL_BY_NAME`; `availableToolsForState` applies phase and prerequisites;
  `providerVisibleTools` hides gated placeholders; `validateToolArgs` enforces
  closed/semi-closed schemas and `normalizeToolArgKeys` mirrors aliases.
- **Handler:** each refusal in `field-work.ts`/`registry-work-orders.ts` returns
  the original `state`; the dispatcher commits only after its guard chain and
  idempotency check (`tools.md#Dispatcher sessions`, source-verified).
- **Engine mutation:** none on refusals. Successful plant/spray orders bind
  resources through `activate_work_order` and settle in `crop-completion.ts` /
  `crop-operations.ts`; the carryover stamp is at `crop-operations.ts` line 1167.
- **Scheduler / Night caller:** `scheduler/index.ts#runScheduler` and
  `engine/tick.ts#runTick`; `fieldMoaResistance` resets same-mode streaks at year
  boundaries (`agronomy.ts` lines 640–644).
- **Persisted state / invariants:** `assertFieldChemicalState` bounds residue;
  `assertStateInvariants` runs after each tick; no refused path mutates state.
- **Observation / alert:** enabling tools are named on every spray refusal;
  the carryover refusal names `advance_one_day`, but the carryover *alert*
  names `get_crop_guide` (HC-01).
- **Ledger / NAV settlement:** no posting on refusals; accepted passes post via
  `agronomy-charges.ts#settleAgronomyCharges`.
- **Exact source symbols:** `field-work.ts` 320–460, `field-work-resistance.ts#sprayThresholdBlock`
  line 118, `application-constraints.ts#weedToolDecision` line 912 /
  `#sprayDriftDecision` line 40 / `#DUPLICATE_SPRAY` line 1138,
  `crop-operations.ts` 1679–1803, `registry-work-orders.ts#resolveOperationSeams`
  line 726 / `#createOperationWorkOrder` line 822.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Spraying refusals are specific and non-destructive | `field-work.ts` 403–460 | source-verified |
| Carryover refusal is specific, non-destructive, recoverable | `field-work.ts` 320–360 | source-verified |
| Mechanical legality is destructive at settlement | `crop-operations.ts` 1751–1803 | source-verified (HC-03) |
| Missing implement names a read tool | `registry-work-orders.ts#resolveOperationSeams` 760–778 | source-verified (HC-06) |

**Gates:** Exposed pass; Reachable pass; Executed static pass; Effective pass;
Observable partial (HC-01); Settled/durable pass; Repeatable/economical not
re-probed.
