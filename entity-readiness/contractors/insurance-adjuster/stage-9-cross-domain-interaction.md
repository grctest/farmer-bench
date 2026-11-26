# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict: Fully functional.** The adjuster relationship touches policy, loss and ledger state only; it creates no work order, consumes no crew or machine capacity, and does not mutate field inventory or sale liens.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| No insurance tool declares a domain prerequisite or staff/capacity predicate | source-verified | `tools/registry/insurance.ts:57-878`; `tools/registry.ts#availableToolsForState` :498-517 |
| No insurance work orders exist in the scheduler's operation set | source-verified | `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `engine/scheduler/index.ts#runScheduler` — no insurance branch; `insurance.ts` never calls scheduler helpers |
| `report_crop_loss` mutates only `insurance.policies` and `notices` | source-verified | `tools/registry/insurance.ts:216-262` (spread state with only `insurance` and `notices` changed) |
| Settlement reads harvest log and standing crop but does not mutate them | source-verified | `engine/finance/insurance-night.ts:105-119` (read-only loops), :178-183 (compute), :240-266 (ledger/cash only) |
| Non-crop policy id must name a real machine, equipment item or structure | source-verified | `engine/non-crop-insurance.ts#hasInsuredAsset` :422-424; `tools/registry/insurance.ts:630-641` |
| Loss derivation reads machine/structure book value and event targets without mutating them | source-verified | `engine/non-crop-insurance.ts#insuredAssetValueCents` :427-448, `#deriveNonCropLossCents` :451-519 |
| Insurance never creates a lien or collateral pledge read by sale outlets | source-verified | search of `insurance.ts`, `insurance-engine.ts`, `non-crop-insurance.ts`, `insurance-night.ts` for lien/pledge symbols: none; `engine/lender.ts#lienSaleGuard` :562 is called by market/machinery/logistics/perennial/leases/manure outlets (`market-system.ts:984`, `machinery.ts:526`, etc.) |
| Insurance does not modify herd, labour or owner-work state | source-verified | `tools/registry/insurance.ts:57-878` has no herd/labour state writes |

## Complete end-to-end trace

- **Public tool/action + exact schema:** all eight insurance tools and `get_insurance_status`; schemas as in stage 1; no `machine_id`, `operator`, `crew`, or `field_id` argument is consumed by an insurance handler.
- **Registration / availability predicate:** domain `insurance`, M/A/E (or `*` for `get_non_crop_insurance`), no `prerequisite`, no `LIVESTOCK_ONLY_TOOLS` membership; `DRY_RUN_DOMAINS` excludes insurance.
- **Handler:** `tools/registry/insurance.ts:67-876`; `tools/registry/observe.ts:1058-1106` for status.
- **Engine mutation:** `insurance.policies`, `programsState.applications/funds`, `scheduled`, `notices`, `ledger`, `finance.cashCents`; never `fields`, `livestock`, `workOrders`, `machinery`, or `labour`.
- **Scheduler / Night caller:** `finance-system.ts:116,118`; `lending-night.ts:101-102`; `engine/scheduler/index.ts` has no insurance participation.
- **Persisted state + invariants:** claim state in `insurance.policies`; no cross-domain seam; `assertStateInvariants` generic checks still hold for these writes except the duplicate-id cases in IA-01/IA-02.
- **Observation / alert:** `get_insurance_status`, `namedDeadlines`, Dec-10 deadline; no field/herd status is changed by a claim.
- **Ledger / NAV settlement:** `cash`/`other_income` / `insurance` / `fines` accounts via `postLedgerEntry`; NAV reads cash and receivables (`scoring.ts:488,508`).
- **Exact source symbols:** `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → `tool.invoke` → insurance engine helpers → Night finance passes → `buildObservation` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS.**
- **Reachable — PASS:** no hidden field/herd/machinery dependency beyond a real insured asset id for non-crop enrollment (which is itself an honest gate).
- **Executed — PASS.**
- **Effective — PASS for scope:** the claim variable changes without silently mutating field inventory or herd state.
- **Observable and recoverable — PASS for scope.**
- **Settled and durable — PARTIAL only because of IA-01/IA-02/IA-03, which are claim-internal rather than cross-domain.**
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

No new stage-9 finding. Cross-domain isolation is source-verified. Existing mint/crash findings (IA-01, IA-02, IA-03, IA-14) remain in scope because they originate in claim handlers, not in field/herd/machinery state.
