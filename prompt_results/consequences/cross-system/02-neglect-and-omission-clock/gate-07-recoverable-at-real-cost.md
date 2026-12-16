# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified.
- Care chores are paid: `src/farmbench/engine/care.ts#CARE_TASK_SPECS` publishes hours, cash cost and health delta; `#recordCareTask` applies the bounded health credit and the tool posts cash separately.
- Machinery: `src/farmbench/engine/machinery.ts#repairMachine` (bounded condition gain for a quote), `#machineMaintenanceCostCents` (service priced at max(quote, NAV uplift) so service cannot mint NAV), `src/farmbench/engine/shop.ts#completeRepairJob`.
- Waste: `src/farmbench/engine/waste-system.ts#chargeWasteDuty` posts the published duty cost once per occurrence with an optional once-key.
- Upkeep: paid completion via `src/farmbench/engine/upkeep.ts#completeUpkeepItem`.
- History retained: care records keep the last 20 per herd (`#MAX_CARE_TASK_RECORDS`, committed-artifact), repairs keep lower condition, and the withdrawal clock is not cleared by treatment.
