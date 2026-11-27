# Verification

Documents and symbols consulted for the harvest-logistics persona.

**Audit frame:** seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/` files in this snapshot.

- **committed-artifact** — root README/CHANGELOG or published reference files; dated evidence only.

- **historical** — earlier audit folders, consulted only as leads after source analysis.

- **runtime-probed** — none; no probe was authorized or performed.

## Design documents read

- `lat.md/crop-operations.md`
- `lat.md/crops.md`
- `lat.md/machinery-labor.md`
- `lat.md/scheduler.md`
- `lat.md/community-welfare.md`
- `lat.md/finance.md`
- `lat.md/scoring.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- root `README.md`, root `CHANGELOG.md`

## Source files read / symbol-traced

- `tools/registry/harvest-logistics.ts`
- `tools/registry/machinery.ts`
- `tools/registry/community.ts`
- `tools/input-schema-fallbacks.ts`
- `tools/registry.ts`
- `runner/tool-validation.ts`
- `runner/dispatcher.ts`
- `engine/harvest-logistics.ts`
- `engine/contractor-capacity.ts`
- `engine/coop-system.ts`
- `engine/labor-system.ts`
- `engine/scheduler/capacity.ts`
- `engine/scheduler/index.ts`
- `engine/machinery-system.ts`
- `engine/machinery.ts`
- `engine/crop-completion.ts`
- `engine/crop-zone-commit.ts`
- `engine/crop-operations.ts`
- `engine/state/field-state.ts`
- `engine/state/invariants-extra.ts`
- `engine/reputation.ts`
- `engine/observe.ts`
- `engine/state/invariants.ts`
- `engine/scoring.ts`

## Checks performed

- All 32 prompt §4 symbol/file pairs exist.
- Caller search: assignGrainCart/bookCustomCrew/setStrawFate called only from `tools/registry/harvest-logistics.ts:39/63/101`; `harvestLogisticsAlerts` only from observe-views.ts:2898; `logisticsFor` only from the tool, its engine module, and registry-work-order-harvest.ts:54.
- `starvationRisk` consumers are alerts (harvest-logistics.ts:235) and invariants-extra.ts:986 only — no scheduler throughput caller.
- `bookCustomCrew` posts a ledger debit to `contractor_expense` (harvest-logistics.ts:161-173) and writes a record but no work order.
- `strawFate` is read only by observe-views.ts:1665 and the tool status response.
- Contractor path live: bookContractor→custom-job-market.ts:158; settleDueContractorBookings→labor-system.ts:702.

## Limits and unresolved checks

- No runtime probe of cart starvation, crew overlap settlement, cancellation/expiry or terminal scheduler state.
- No persona-specific 365-day profitability measurement.
