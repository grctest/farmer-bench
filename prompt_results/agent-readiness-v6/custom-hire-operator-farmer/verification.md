# Verification — Custom-hire operator

Current-source re-audit (batch 064). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified**: direct reads of `lat.md/` docs and named registry/engine symbols, including the exact work-order construction line and fallback key tables.
- **committed-artifact**: reference baseline marks seeds 1–3 unprofitable; not proof of runtime.
- **historical**: prior leads retained only where reconfirmed.
- **runtime-probed**: none (no dispatcher probe, test chain, or model provider).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F26-01 | Open (High) | `custom-job-market.ts#customJobFieldEffect` still contains `{ ...order, operation: 'till' }` after deriving the service-based order. | **Still open** |
| F26-02 | Open (Low) | No `quote_custom_job`/`accept_custom_job` entry in `TOOL_ARG_KEYS_BY_NAME`; keys resolve through `COMMON_TOOL_ARG_KEYS`. | **Still open** |
| V26-01 | Fixed | `settleDueContractorBookings` called from `labor-system.ts`. | **Remains fixed** |
| V26-02 / V26-03 / V26-04 | Fixed | Standing helpers called; capacity-bound work order created; revenue consistently `netCents`. | **Remain fixed** |

## Claims deliberately not made

- No claim that a quote/accept/deliver dispatcher sequence executed successfully.
- No claim of persona profitability; economics unverified and reference unprofitable.

## Sources read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/enterprise-economics.md`, `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/finance-night.md`; and source files `tools/registry/market-channels.ts`, `tools/registry/finance.ts`, `tools/registry/machinery.ts`, `tools/registry/markets.ts`, `tools/registry/shop.ts`, `tools/registry/community.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry.ts`, `engine/custom-job-market.ts`, `engine/ancillary-income.ts`, `engine/contractor-capacity.ts`, `engine/coop-system.ts`, `engine/equipment-acquisition.ts`, `engine/machinery-system.ts`, `engine/shop.ts`, `engine/machinery.ts`, `engine/scheduler/capacity.ts`, `engine/reputation.ts`, `engine/community.ts`, `engine/finance.ts`, `engine/observe.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `runner/dispatcher.ts`.
