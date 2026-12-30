# Stage 11 — Death, disposal and disease failure

## Scope

Dead stock not cashed; disposal (render/bury/compost) with real cost;
invariants/ledger reject receivable for dead/quarantined; failure state
durable; sale-after-death rollback.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `husbandry_task {task:'dispose', method:'render'|'compost'}`; `manage_livestock action:depopulate`; `cull_livestock` refuses deadstock |
| Reachable | Pass | source-verified | paid disposal; render 5,000¢, compost 1,500¢ (needs bedding ≤30 d) |
| Executed | Pass | source-verified | `disposalClock`, `COMPOST_COLD`, late fine, dead-row removal |
| Effective | Pass | source-verified | deadstock sale gate clears after paid disposal; dead animals never pay cash |
| Observable | Pass | source-verified | `DEADSTOCK_NOT_SALEABLE` with enabling tool; `dispose` care record; `get_herd_status` alerts |
| Settled & durable | Pass | source-verified | once-keyed ledger costs; death movements; invariant reserves |
| Repeatable | Pass | source-verified | `disposalCompoundingPreview` nightly |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Mortality | Night integer head loss + debt via `settleMortality`; death movement appended | `livestock-tick-helpers.ts`; `livestock-tick.ts:1876` | source-verified |
| Dead stock gate | `livestockSaleGate` scans `herd.individuals` for status/healthStatus `dead` → `DEADSTOCK_NOT_SALEABLE` | `livestock-sale-gate.ts:730-760` | source-verified |
| Disposal handler | `husbandry_task task:'dispose'`: renders 5,000¢, compost 1,500¢ with fresh bedding; late fine; removes dead individual rows | `animal-care.ts:683-780` | source-verified |
| Compounding | `advanceDisposalCompound` charges `disposalCompoundCharge` toward cap, adds outbreak risk | `livestock-husbandry.ts:1551-1570` | source-verified |
| Failure state | reportable disease quarantine/standstill persists until `daysRemaining` 0; `call_vet` refuses reportable; DON feed hazard raises notice + health/mortality | `livestock-reportable.ts`; `livestock-tick.ts:1467-1490` | source-verified |
| Invariants | herd `manureKg`/reserves ≥0, health 0..100, `MAX_SOW_HEAD` ≤8 | `invariants-livestock.ts:539-560` | source-verified |
| Ledger | disposal/renderer costs posted to `losses`/`cash`; book value write-offs via `livestockWriteOffEntries` | `ledger.ts`; `livestock-value.ts` | source-verified |

## Findings

- No open findings specific to death/disposal; SW-05 (facility capacity) and
  SW-03 (economics) are cross-stage.
- Rollback after death: `livestockSaleGate` returns `DEADSTOCK_NOT_SALEABLE`
  before any cash or head mutation; disposal removal clears the gate.

## Verdict

**Fully functional** for mortality, deadstock refusal, paid disposal and
durable failure state.

