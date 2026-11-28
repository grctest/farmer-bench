# Findings and fixes — contractor-only capacity guard (re-audit)

Severity: **High** = usable alternate path or correct wire contract broken; **Medium** = economics/observability gap; **Low** = disclosure; **Design** = documented constraint. Fixes are prose proposals only; no source/test/config/`lat.md`/golden file was changed.

## Open findings

### CG-3′ (High) — overlap guard returns an unregistered result code
The new overlap rejection in `[[src/farmbench/tools/registry/machinery.ts#hire_contractor]]` (`:2273–2285`) emits `WINDOW_OVERLAP`, which is absent from `TOOL_RESULT_CODES`/`BOUNDARY_RESULT_CODES`/canonical sets. `[source-verified]` plus `[runtime-probed]` `isKnownToolCode('WINDOW_OVERLAP') === false`; `[[src/farmbench/runner/dispatcher.ts#invokeToolCore]]` (`:1460–1467`) rewrites unknown codes to `HARNESS_ERROR`.
**Fix:** register `WINDOW_OVERLAP` in `tool-codes.ts` result-code union and set, then add a dispatcher regression asserting an overlapping booking returns `rejected`/`WINDOW_OVERLAP` (not `HARNESS_ERROR`).

### CG-1 (High) — capacity tools are blind to contractor slots
`[[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]]` (`:193–230`) and `[[src/farmbench/tools/registry/scheduler.ts#get_action_capacity]]` (`:177–250`) expose only owned crew/machines/trucks. `[source-verified]`
**Fix:** add an optional `contractorCapacity` block sourced from `contractorMarketView` and outstanding booking crew-days; keep truck slots owned-fleet-only; assert the block changes after a booking at the same clock.

### CG-4 (Medium) — two quote tools disagree after bookings
`[[src/farmbench/tools/registry/markets.ts#get_contractor_rate]]` (`:250–269`) returns raw `contractorWeekQuote`; `[[src/farmbench/tools/registry/machinery.ts#contractorMarketView]]` (`:553–560`) applies `contractorAdjustedRemainingPct`. `[source-verified]`
**Fix:** have `get_contractor_rate` reuse `contractorMarketView(state, seed, 9)` and return raw + adjusted quotes; add a parity test for the same `(service, week)`.

### CG-6 (Medium) — no contractor-only driver / viability band
Reference artifact and `runScriptedFarmYear` publish only owned-machine years; `check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` is a sign-consistency check, not a profitability gate. `[committed-artifact]`, `[source-verified]`
**Fix:** add a deterministic `contractor_only_year` driver, publish a band, then add a profitability floor — without hand-editing the fixture.

### CG-7 / CG-5 (Low) — read views omit cause fields
Cancellation result omits the forfeiture notice id; market/reputation views omit honoured/cancelled history. `[source-verified]`
**Fix:** echo `NOTICE-CONTRACTOR-FORFEIT-*` id and score delta; add a bounded `contractorJobHistory` readout.

### CG-2 (Design) — plant/spray from a booking needs a multi-call chain
`bookOnly` hire → `plant_field`/`spray_field`; no single-call job and no capacity hint for the chain. `[source-verified]`
**Fix:** document the chain in `lat.md/scheduler.md` and surface it as an `enablingTool` hint.

## Now-fixed since the earlier pass (not re-reported as open)
- Overlapping windows accepted / only start week charged — **fixed** by `machinery.ts:2255–2285` and multi-week `bookedCrewDaysForWeek` (`d65e9624`). `[source-verified]`
- Split 15%/25% cancellation constants — **fixed** (both 0.25). `[source-verified]`
- `nextAvailableWeek` pointing at a full week — **fixed** via `nextWeekWithCapacityFor`. `[source-verified]`
- `ENABLING_TOOL_REQUIRED` unmapped → `HARNESS_ERROR` — **fixed** (registered). `[source-verified]`
- No public reputation write / no Night booking settlement / booking id unconsumed — **fixed**. `[source-verified]`
- `get_contractor_market` absent / quote horizon one week — **fixed** (9 weeks). `[source-verified]`
- `get_contractor_rate` trusting caller prices — **fixed** (ignores them); only context parity (CG-4) remains. `[source-verified]`

## What held
Seeded pool/quote curve and capacity cap, 25% idempotent cancellation, contractor standing writes, same-week capacity drawdown, overlap rejection (modulo CG-3′), Night settlement, truck-slot bounds, provider-free operation.
