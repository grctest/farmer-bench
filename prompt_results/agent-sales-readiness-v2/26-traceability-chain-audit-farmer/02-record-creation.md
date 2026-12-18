# 02 - Record creation

Call `recordChainAudit`: is it exposed, and does it mutate a durable record?

**Answer: exposed and durable, but not trustworthy.** The tool exists, writes
into hashed farm state, and is validated by the invariant hub. Three defects
make the written record misleading: engine callers persist `missing` even when
they pass `complete`, the tool response echoes the requested status, and the
bounded record list silently drops old evidence.

## Docs cited

- `lat.md/compliance-trade.md` (Chain audit and verification; Records and
  logbooks).
- `lat.md/enterprise-economics.md` (Chains and sale paths).
- `lat.md/invariants.md` (Advanced systems).

## Exposure and durability (source-verified)

- Entry: `src/farmbench/tools/registry/foundation.ts` lines 250-256,
  `record_chain_audit`, domain `chains`, phase `*`.
- Handler: `foundation.ts` lines 1161-1230. It validates `dutyId` against
  `allDuties()`, validates the chain/duty pair, validates `evidenceTool`
  against `duty.toolNames`, then calls `recordChainAudit`.
- Writer: `src/farmbench/engine/chain-audit.ts#recordChainAudit` lines 117-191.
  It writes `state.chainAudit.records` (sliced to
  `MAX_CHAIN_AUDIT_RECORDS`) plus `lastAuditYearIndex`/`lastAuditDay`.
- Persistence: `state.chainAudit` is a member of `ExtendedFarmSystems`
  (`src/farmbench/engine/state/types.ts` line 536) so it is canonical-hashed and
  saved with the run.
- Validation: `src/farmbench/engine/state/invariants-advanced-systems.ts`
  lines 321 and 1149-1181 bound the array and validate each row's id, chain,
  duty, status, year/day and note length.

So the answer to "does it mutate a durable record" is yes. The question is
whether the record means what it says.

## What is broken or missing for an AI agent

### 1. Engine callers pass `complete` and persist `missing`

`chain-audit.ts#dutyEvidenceFor` (lines 101-114) only accepts a **completed work
order** whose `operation` equals the duty id or appears in `duty.toolNames`.
Work-order operations are the closed list in
`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (lines
71-101). Most duty ids and tool names are not operations.

Every other engine writer therefore records `missing`:

- Honey harvest: `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
  lines 373-404 call `recordChainAudit(..., {chainId:'apiary-season',
  dutyId:'harvest-sell', status:'complete', evidenceTool:'manage_bees'})`.
  `harvest-sell` is not a work-order operation, so the persisted row is
  `missing` on every harvest.
- Value-added batches: `src/farmbench/engine/value-added-processing.ts` line
  1109 records `VALUE_ADDED_PRODUCTION_DUTY_ID` (`cleanout`) as complete with
  `process_value_added_batch`; neither is a work-order operation.
- Livestock paperwork: `src/farmbench/tools/livestock/registry-livestock-followups.ts`
  lines 128-137, 357-366, 485, 807, 867, 916, 973 record `records` with
  `manage_livestock`/`file_report`; `records` is not an operation.

The writes are not harmless: each one appends a `missing` row that consumes the
64-record budget (Probe E).

<a id="probe-c"></a>
### Probe C - which duties a completed work order can evidence

```
crop-season/plant: evidenceableOps=[plant]
crop-season/fertilize: evidenceableOps=[fertilize]
crop-season/spray: evidenceableOps=[spray]
crop-season/harvest: evidenceableOps=[harvest]
crop-season/dry-store: evidenceableOps=[store_grain]
... (all other chains) evidenceableOps=[]
reachable duties via work-order evidence: 5/31
```

Method: for each chain/duty in
`src/farmbench/engine/lifecycle-chains.ts#LIFECYCLE_CHAINS`, intersect
`[duty.id, ...duty.toolNames]` with `WORK_ORDER_OPERATIONS`. This is exactly the
predicate `dutyEvidenceFor` applies to `order.operation`.

<a id="probe-f"></a>
### 2. The tool response reports the requested status, not the persisted one

`foundation.ts` lines 1219-1228 return `{status}` from the parsed input and
`record: recorded.chainAudit?.records?.at(-1)`. Probe F (real handler, minimal
state with no work orders):

```
record_chain_audit envelope:
{"code":"OK","data":{"chainId":"crop-season","dutyId":"plant",
 "title":"Plant the selected variety in its window","status":"complete",
 "record":{"id":"AUD-0-1-plant","chainId":"crop-season","dutyId":"plant",
 "status":"missing","yearIndex":0,"day":1},"poultryNextActions":[]}}
```

One response says both `complete` and `missing`. An agent that reads the
top-level field believes the duty is fixed.

<a id="probe-e"></a>
### Probe E - record retention and year scoping

Starting from one real complete row (a completed `plant` work order), then
adding 70 later audit rows on distinct days:

```
after evidencing plant: {"complete":1,"missing":30,"waived":0,"total":31} traceable= false
after 70 distinct-day rows: {"complete":0,"missing":31,"waived":0,"total":31} records= 64 traceable= false
plant row now: {"chainId":"crop-season","dutyId":"plant","status":"missing","yearIndex":0,"day":71}
```

`MAX_CHAIN_AUDIT_RECORDS` is `max(64, duties*2)` = 64 (`chain-audit.ts` lines
34-37) and the writer keeps only the last 64 rows (line 186). Completed evidence
is silently evicted by later noise.

Separately, `chainAuditReport` (lines 44-73) matches the newest row per
chain/duty **without filtering on year**. A complete row recorded in year 0 is
reported as complete in year 1:

```
year 1 report reads year-0 plant record as:
{"chainId":"crop-season","dutyId":"plant",... "status":"complete",
 "evidenceTool":"plant_field","yearIndex":0,"day":1}
```

Custody evidence therefore neither expires nor survives reliably - it is
year-blind and budget-pruned at the same time.

## How to fix

- `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor`: derive evidence from
  the persisted operation that actually happened (work order, movement
  certificate, value-added batch, harvest log, filed operations-log row), keyed
  by duty, instead of requiring a work-order operation name match.
- `chain-audit.ts#recordChainAudit`: keep one row per `(chainId, dutyId,
  yearIndex)` (replace, not append), so daily noise cannot prune a year's
  evidence and a prior year cannot satisfy the current one.
- `src/farmbench/tools/registry/foundation.ts` lines 1219-1228: return
  `record.status` (or omit the top-level `status`) so the response cannot
  contradict the persisted row.
- `registry-apiary-harvest.ts` line 373 and
  `value-added-processing.ts` line 1109: pass the settled operation's real
  evidence id once the evidence resolver accepts non-work-order operations.
