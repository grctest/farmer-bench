# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** Partially functional; **economic viability Not verifiable** from source only. All claims `source-verified` (one `committed-artifact` noted); runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day / 1460-tick horizon, second season considered.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Priced path exists for purchase/lease, diesel, service, parts, lay-up, resale/auction and cure-graded lots | stages 1–11 source symbols; `engine/scoring.ts:461-462,549,571` | `source-verified` | Repeatable | Pass at source level |
| Small acreage can favour custom hire | `tools/registry/machinery.ts#get_contractor_market:845-884`, `#hire_contractor:888-1427`, `engine/contractor-capacity.ts#contractorQuotedRateCents` vs buy 6,800,000¢ / lease 153,000¢/mo | `source-verified` | Economic | Plausible but not measured; no dispatcher run |
| Advertised 2 ac/h does not bound a season's harvest hours | `tools/registry-work-orders.ts:317-319`, `engine/physics.ts:75-78`, `catalog/economics.ts:148-163` | `source-verified` | Repeatable | **Fail — `PH2-002`** |
| Stone/bruise memory persists across nights and into sale | `engine/crop-quality.ts#advanceStoredCropQuality:465-506`, `engine/agronomy.ts:1362-1367` | `source-verified` | Durable | Pass |
| Condition/hours/service memory persists; no state reset at year boundary for `laidUp` | `engine/machinery.ts#applyMachineWear:175-198`, `invariants.ts:896-905`; grep shows no `laidUp` clear | `source-verified` | Repeatable | Partial — `PH2-003` |
| Published reference profitability is whole-farm, not harvester-only | `README.md:3-5`, `CHANGELOG.md:5,9`, `docs/reference/scripted-year-baseline.json` (committed artifact) | `committed-artifact` | Economic | Not applicable to a single machine |
| Guard paths fail safely without harness faults | dispatch classification `runner/dispatcher.ts:1363-1421`; `core/errors.ts#ToolInputError` | `source-verified` | Repeatable | Pass at source level; no runtime probe |

## Full end-to-end trace

- **Public tool / exact schema:** the full stage 1–11 tool set via generated/one hand-written (`lay_up_machine`) closed schemas; horizon guard at `runner/dispatcher.ts:1195-1223` and `advance_one_day` path.
- **Registration / availability predicate:** unchanged; `availableToolsForState` at `registry.ts:498-517`; phase locks M/A/E and `schedule_maintenance` E.
- **Handler:** dispatch validation → normalization → handler → state; `invokeTool` idempotency at `dispatcher.ts:774-792,838-867`.
- **Engine mutation:** machinery/finance/inventory/work-order seams listed per stage; all persist across ticks.
- **Scheduler / Night caller:** `runTick` runs the canonical 16-system order (`engine/tick.ts:26-43`), scheduler before machinery, with `assertStateInvariants` after each tick (`:102-104`).
- **Persisted state + invariants:** safe-integer money/lot quantity, unique ids, balanced ledger, condition bounds; `engine/state/invariants.ts:795-805,842,896-905`.
- **Observation / alert:** `buildObservation`, opportunity slice, deadlines and enabling tools; gaps `PH2-004/010`.
- **Ledger / NAV settlement:** all money via `postLedgerEntry`; NAV machinery bucket `scoring.ts:461-462`; no double count of asset and proceeds.
- **Callers / rollback / duplicates / units:** no runtime success claimed; source-only reasoning can prove the dead catalog-rate branch and the unit mismatch but cannot prove a 365-day dispatcher path succeeds.
- **Verdict split:** technical support = Partially functional; economic viability = Not verifiable. Neither the scripted reference nor one seed establishes this machine's profitability.

## Finding references

- `PH2-002` (High), `PH2-003` (High), `PH2-005` (High), `PH2-009`/`PH2-010` (Medium) distort any hand-derived harvester P&L; all economic conclusions are withheld.
