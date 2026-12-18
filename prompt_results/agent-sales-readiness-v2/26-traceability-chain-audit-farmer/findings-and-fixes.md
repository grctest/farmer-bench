# Findings and fixes

Ranked by severity. Every finding cites a file/symbol pair with its live-caller
chain and, where a number is claimed, a fixed-seed probe (seed `1`, the default
from `src/farmbench/settings.ts#resolveSeed`) against the real helper or the
real registered tool handler. Probe snippets are in the stage documents
(01-08); the outputs are repeated here.

Severity: **CRITICAL** = the loop cannot work end to end; **HIGH** = a documented
mechanic is unreachable or lies to the agent; **MEDIUM** = value is lost,
delayed or misleading; **LOW** = honesty/consistency defect with no score
effect.

---

<a id="t-01"></a>
## T-01 - CRITICAL - Chain completeness `traceable` is unreachable in legitimate play

**Evidence.** `src/farmbench/engine/chain-audit.ts#chainAuditTraceable` (lines
94-98) requires `summary.complete === summary.total` over all 31 duties of
`src/farmbench/engine/lifecycle-chains.ts#LIFECYCLE_CHAINS`.
`src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` (lines 101-114) only
accepts a completed work order whose `operation` equals the duty id or is in
`duty.toolNames`. `WORK_ORDER_OPERATIONS`
(`src/farmbench/engine/scheduler/work-orders.ts` lines 71-101) intersects only
5 of the 31 duties (Probe C). `waived` rows are not `complete` (Probe D).

**Probe C:** `reachable duties via work-order evidence: 5/31`.
**Probe D:** recording all 31 as complete -> `{"complete":0,"missing":31,...
"traceable":false}`; waiving all -> `{"complete":0,"missing":0,"waived":31}`,
`traceable:false`.
**Probe F (real handler):** `get_chain_audit` -> `0/31 complete`, `traceable:false`.

**Live impact.** `src/farmbench/engine/community.ts#neighbourSaleBlock`
(lines 382-395) blocks honey/co-op sales forever;
`src/farmbench/engine/verification.ts#verificationFieldsFor` (lines 899-907)
sets `auditReady:false` forever; the NAV bucket and clean-audit credit in T-04
never fire.

**Fix.**
- `chain-audit.ts#dutyEvidenceFor`: resolve evidence from any persisted
  operation record for the duty (work order, movement certificate, value-added
  batch, harvest entry, filed operations-log row), not only work-order
  operation names.
- `chain-audit.ts#chainAuditReport`: scope to active domains or to the chain
  owning the product; expose `chainTraceable(state, chainId)` instead of one
  global boolean.
- `chain-audit.ts#chainAuditTraceable`: decide whether `waived` clears; if yes,
  count it, if no, never present it as a remedy.

---

<a id="t-02"></a>
## T-02 - CRITICAL - Honey lots are minted without lineage and every harvested honey lot sale is refused

**Evidence.** `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
lines 377-390 mint the honey lot with only `id`, `productId`, `quantity`,
`unit`, `valueCents`, `grade` and optional `lotHoldUntilTick`.
`src/farmbench/engine/food-safety.ts#traceabilityComplete` (lines 432-455)
returns false for that shape (Probe B). `residueTestRequired('honey_extracted')`
is true (`food-safety.ts` lines 17-29, 47-51), so
`src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 757-772 refuse
with `TRACEABILITY_INCOMPLETE`. The honey buyer-band machinery at lines
1088-1128 is behind that refusal. The neighbour/co-op route is blocked by T-01
(`community.ts` lines 382-395).

**Probe B:** honey-like lot `false`; `+origin.herdId` / `+harvestReport` /
`+processedFromLotId` -> `true`.

**Live impact.** Harvested honey cannot be sold through `sell_product`, donated
or traded to a neighbour/co-op. The apiary enterprise's product outlet is dead
unless the honey is processed into a finished good.

**Fix.**
- `registry-apiary-harvest.ts`: stamp a lineage field that
  `traceabilityComplete` accepts - `processedFromLotId` from the apiary's
  stored honey source lot, or a colony custody stamp once
  `traceabilityComplete` accepts `origin.colonyId`. A bare `origin.herdId` is
  wrong for honey because there is no source herd.
- `registry-livestock-sales.ts` lines 757-772: the comment claims "honey uses
  the apiary lineage check above", but `lineageProducts` excludes honey
  (lines 773-776) and the check above is withdrawal-only. Either stamp lineage
  or exempt honey from the lot-lineage gate and rely on the explicit apiary
  gates.

---

<a id="t-03"></a>
## T-03 - HIGH - `TRACEABILITY_INCOMPLETE` names `record_chain_audit` but the gate reads lot lineage

**Evidence.** `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` lines
909-914 return `{code:'TRACEABILITY_INCOMPLETE', enablingTool:'record_chain_audit'}`,
but the decision is `traceabilityComplete(lot)` (lines 432-455), which reads
only lot fields. `chain-audit.ts#recordChainAudit` (lines 183-190) writes only
`state.chainAudit`. Live callers: `markets-tool-sell-spot.ts` lines 428-447,
`market-channels.ts` lines 895-921, `markets.ts` lines 749-763,
`community.ts` lines 1467-1470 (donation). `registry-livestock-sales.ts` line
769 names `manage_livestock action:inspect`, which also cannot add lineage.

**Live impact.** An agent follows the named tool, spends rounds, sees the tool
report `status: complete` (T-05), and the refusal repeats. For an untraceable
lot, no lawful path exists except processing into a child lot or disposal.

**Fix.**
- `food-safety.ts` line 913: name a real remedy, or add a
  `repair_lot_lineage` action that accepts a persisted source-lot/source-herd
  proof and stamps `processedFromLotId`/`origin` on the lot.
- Alternatively, have `recordChainAudit` write a per-lot custody stamp into
  `state.inventory` that `traceabilityComplete` reads, so the named tool
  actually matters.
- `registry-livestock-sales.ts` line 769: replace with the same remedy.

---

<a id="t-04"></a>
## T-04 - HIGH - Clean-audit credit and traceability NAV bucket are unreachable

**Evidence.** `src/farmbench/engine/verification.ts#verificationFieldsFor`
lines 899-907 require `report.traceable`; `#cleanAuditCreditCents` lines
910-913 returns the 5,000-cent credit (`CLEAN_AUDIT_CREDIT_CENTS`, line 686)
only when `auditReady`. `#recordVerificationOutcome` lines 791-833 is the only
writer of `traceabilityCreditCents` (line 795) and the only poster of the
clean-audit cash entry (lines 805-817). `scoring.ts` lines 697-707 and 923 read
the bucket. Because of T-01 the prerequisite can never be met.

**Live impact.** The traceability NAV bucket is always zero; the 5,000-cent
credit never posts; `get_verification_status`
(`tools/registry/records.ts` lines 89-113) permanently reports
`chain_duties` as an unmet prerequisite.

**Fix.** After T-01, add a reachable regression: run the chain/verification
actions on seed `1` and assert a non-zero `traceabilityCreditCents` and one
credit posting. If the credit is not meant to be earnable, delete the bucket
and the lens rather than shipping a zero-valued promise.

---

<a id="t-05"></a>
## T-05 - HIGH - `record_chain_audit` returns the requested status, not the persisted one

**Evidence.** `src/farmbench/tools/registry/foundation.ts` lines 1219-1228:
the envelope carries `status` (parsed input) and `record` (persisted row).
Probe F against the real handler: top-level `status:"complete"` while
`record.status:"missing"`.

**Live impact.** The agent believes it has repaired custody when it has not;
combined with T-03 it creates a loop of futile calls.

**Fix.** `foundation.ts` lines 1219-1228: return `recorded.chainAudit?.records?.at(-1)?.status`
(or omit the top-level field) and include a reason when the requested status
was downgraded.

---

<a id="t-06"></a>
## T-06 - HIGH - Observation chain slice counts records, not duties, and hides missing duties

**Evidence.** `src/farmbench/engine/observe-views.ts` lines 1677-1694 count
`state.chainAudit?.records` filtered by status and return `chain:null` when the
array is empty. `chainAuditReport` (Probe F) reports 31 duties missing on the
same kind of state. No `traceable` flag is published, and `honeySaleBlocked`
(line 1729) covers only the apiary withdrawal clock.

**Live impact.** The agent sees "no chain" or "3 complete / 1 missing" while
31 duties are open, and cannot see the chain gate that will refuse honey.

**Fix.** `observe-views.ts` lines 1677-1694: call `chainAuditReport(state)` and
publish `traceable`, `summary` and per-duty `outstanding` (the `get_chain_audit`
authority), plus a `honeyChainBlocked` flag when the honey outlet is gated.

---

<a id="t-07"></a>
## T-07 - MEDIUM - Chain evidence is not year-scoped

**Evidence.** `chain-audit.ts#chainAuditReport` lines 44-73 find the newest row
per chain/duty without filtering `record.yearIndex`. Probe E: a year-0 `plant`
record is reported `complete` in year 1.

**Live impact.** A stale prior-year audit can satisfy this year's honey gate
(if T-01 is fixed) and the audit-ready read; conversely current-year work is
credited to the wrong season.

**Fix.** `chainAuditReport`: filter rows to `state.clock.yearIndex` (or apply
the chain's `chainSeasonStage` window) before choosing the newest row; add a
`staleYearIndex` field for disclosure.

---

<a id="t-08"></a>
## T-08 - MEDIUM - Bounded chain records prune completed evidence

**Evidence.** `chain-audit.ts` lines 34-37 define
`MAX_CHAIN_AUDIT_RECORDS = max(64, duties*2)` and line 186 slices the array.
Probe E: after 70 later distinct-day rows, `complete` fell 1 -> 0 and the plant
row read `missing`.

**Live impact.** Even the 5 reachable duties lose evidence over a long season,
and engine-written `missing` rows (T-01 evidence chain) accelerate it.

**Fix.** Keep one row per `(chainId, dutyId, yearIndex)` as in T-07, or raise the
cap and evict only `missing` rows first; never evict a `complete` row while a
`missing` row for the same year exists.

---

<a id="t-09"></a>
## T-09 - MEDIUM - Lineage affects only foreign-matter risk and freezes on first draw

**Evidence.** `food-safety.ts#residueTestOutcome` lines 273-279: residue risk is
withdrawal-only (0.65), foreign matter is `traceable === false ? 0.2 : 0`. Probe
A, seed `1`, 100 lots: traced 0 fail, untraced 19 fail, withdrawal 67 fail;
`L-probe-1` identical for traced and untraced. `#lotConsumptionBlock` lines
917-931 prefer a persisted result over a fresh draw, so a later lineage repair
cannot change a tested lot's outcome.

**Live impact.** "Lineage reduces rejection" is a 20% coin flip on one branch,
not a custody-to-risk mechanism. Worse, every lot that can actually be sold is
traceable and withdrawal-free, so both risks are zero and the seeded sale-side
test is a guaranteed pass - it can never produce the buyer rejection the docs
describe. A persisted result also freezes: a clean screen taken before a
treatment keeps masking at the lot gate, and an untraceable fail can never be
re-tested after a lineage change.

**Fix.** Make lineage a deterministic gate or a documented multiplier on both
risks; allow a new sample id to re-test after a lineage or withdrawal change;
document the 0.2 branch in `compliance-trade.md`.

---

<a id="t-10"></a>
## T-10 - MEDIUM - Traceability lens evidence is synthetic

**Evidence.** `src/farmbench/runner/lifecycle-drivers-environmental.ts#verificationLens`
lines 649-666 writes `traceabilityCreditCents` directly through
`extendedTransform`, and lines 1102-1108 register the `verified/unverified`
60,000/0 lens. No chain-audit action runs in the arm.

**Live impact.** The committed counterfactual shows a priced delta that no
played loop can produce; it cannot falsify T-01/T-04.

**Fix.** Rebuild the lens arms to perform the chain/verification actions
through the dispatcher, or mark the row `synthetic` (the harness already has
that label in `src/farmbench/validity/counterfactual.ts#multiSeedLensResults`)
and exclude it from traceability claims.

---

<a id="t-11"></a>
## T-11 - LOW - `clear_honey_residue` names a function as an enabling tool

**Evidence.** `src/farmbench/tools/registry/food-safety-residue-lab.ts` line
488 returns `enablingTool: 'honeyTradeBlocked'`; that is a handler function in
`registry-apiary-harvest.ts`, not a registered tool. The enabling-tool
integrity gate (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`)
would reject it if it were routed through a notice; it is a plain success
payload.

**Fix.** Return a registered tool (`manage_bees`, `sell_product`) or omit the
field.

---

<a id="t-12"></a>
## T-12 - LOW - Apiary chain-of-custody stages have no writers

**Evidence.** `src/farmbench/engine/bees.ts` line 356 declares
`extraction|storage|delivery|residue_test`; the only tool-layer writer records
`extraction` (`registry-apiary-harvest.ts` line 348). The
`auditedResample` branch of `clearApiaryResidueViolation`
(`food-safety.ts` lines 1061-1063) therefore cannot fire.

**Fix.** Add writers for storage/delivery/residue_test at the corresponding tool actions, or remove the declared stages and the dead branch.

---

<a id="t-13"></a>
## T-13 - LOW - `get_apiary_quality` promises chain state it does not return

**Evidence.** `src/farmbench/tools/registry/foundation.ts` lines 191-194
describe "chain-of-custody audit state", but the handler at lines 1144-1157
returns only `apiaryQuality(...)` and `src/farmbench/engine/apiary-quality.ts`
reads no chain-audit rows.

**Fix.** Include the apiary `chainAudit` rows in the response, or narrow the
description.

---

<a id="t-14"></a>
## T-14 - LOW - `apiaryWithdrawalActive` is an orphan duplicate of the honey hold logic

**Evidence.** `src/farmbench/engine/food-safety.ts#apiaryWithdrawalActive`
(lines 491-498) has no caller anywhere under `src/` (grep finds only its
definition). The live path `#apiarySaleBlocked` (lines 1024-1039) re-implements
the same clock comparison through `honeyLotHoldUntilTick` and `lotHoldActive`.
The helper is exported from its module, so a consumer can import a divergent
copy of the rule.

**Fix.** Delete `apiaryWithdrawalActive`, or make `apiarySaleBlocked` call it so
there is one authority.

---

## Summary table

| Id | Severity | Status | One line |
|---|---|---|---|
| T-01 | CRITICAL | BROKEN | `traceable` needs 31/31 duties; 5 are evidenceable and waivers do not count |
| T-02 | CRITICAL | BROKEN | Honey lots have no lineage; every honey sale is refused |
| T-03 | HIGH | BROKEN | Traceability refusal names a tool that cannot clear it |
| T-04 | HIGH | BROKEN | Clean-audit credit and NAV bucket depend on T-01 |
| T-05 | HIGH | BROKEN | Tool response contradicts the persisted record |
| T-06 | HIGH | BROKEN | Observation counts records, not duties |
| T-07 | MEDIUM | BROKEN | Year-blind chain evidence |
| T-08 | MEDIUM | BROKEN | 64-row cap evicts completed evidence |
| T-09 | MEDIUM | WEAK | Lineage only toggles a 0.2 foreign-matter band and freezes |
| T-10 | MEDIUM | PROXY | Committed lens writes the credit field directly |
| T-11 | LOW | BROKEN | Phantom enabling tool in a success payload |
| T-12 | LOW | DEAD | Declared apiary stages have no writers |
| T-13 | LOW | MISLEADING | Tool description overpromises |
| T-14 | LOW | ORPHAN | `apiaryWithdrawalActive` has no caller and duplicates the live rule |

**Verdict: NOT READY.** A traceability-backed sale works end to end only in the
narrow sense that a residue screen on a lineaged animal-product lot can settle.
Chain-of-custody records neither reduce rejection nor improve realized cash.
