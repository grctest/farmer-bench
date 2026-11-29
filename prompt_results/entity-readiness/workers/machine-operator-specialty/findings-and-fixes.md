# Findings and fixes — Machine operator specialty

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

| ID | Severity | Status | Class | Finding | Source evidence |
|---|---|---|---|---|---|
| MO-01 | Low | open (doc drift) | source-verified | `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority. | `labour-management.ts:22,514,717` |
| MO-02 | Medium | partially fixed | source-verified | Night −12 recovery now applies to ordinary day hands; skipped for overtime, injured, night-exposed. | `labor-system.ts:876-893,1020-1044` |
| MO-03 | Medium | open | source-verified | Night accrues wages only; penalty/premium quoted, injury comp claims posted. | `labor-system.ts:1057-1061,1100-1226`; `labor-payroll.ts:19` |
| MO-05 | High | open | source-only | No authorized fixed-seed 365-day run; role profitability not runtime-probed. | source-only; no runtime evidence |

## Fix proposals and regression scenarios

- **MO-01** (Low, open (doc drift)) — **Fix:** Update doc citations; keep the legacy citation annotated as drift. **Positive regression:** `labour-management.ts` exports hire/train functions. **Negative regression:** No American-spelling module resolves.
- **MO-02** (Medium, partially fixed) — **Fix:** Apply recovery to all surviving hands and charge night exposure separately if desired. **Positive regression:** An 11 h non-overtime hand sheds 12 fatigue at Night. **Negative regression:** An injured/night-exposed hand is not returned to availability.
- **MO-03** (Medium, open) — **Fix:** Document two-phase settlement and comp posting. **Positive regression:** One `pay_payroll` call moves the payable once. **Negative regression:** A second call posts no cash change.
- **MO-05** (High, open) — **Fix:** Obtain operator authorization and record probe configuration. **Positive regression:** A seeded run reaches terminal state with intact invariants. **Negative regression:** Guard paths fail with specific codes and no harness fault.

## Now-fixed / resolved items (no longer reproduce)

- MO-04 'cold-start/lay-up/trafficability applied only at execution' — RESOLVED: `scheduler/machine-capability.ts:100-282` is a shared pre-bind/activation gate returning `COLD_START_REFUSED`, `MACHINE_LAID_UP`, `FUEL_EMPTY`, `DUE_SERVICE`, `MACHINE_OUT_OF_SERVICE` with enabling tools; trafficability gated at creation/dispatch (`registry-work-order-planting.ts:664`, `scheduler/index.ts:832`). _[source-verified]_
- Prior missing combine setting-window consumers — resolved: `machinery.ts:1352-1397` with persisted loss. _[source-verified]_
- Prior blanket Night-recovery blocker — fixed for ordinary hands. _[source-verified]_
