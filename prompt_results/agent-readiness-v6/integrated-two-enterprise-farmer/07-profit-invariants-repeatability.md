# Stage 7 - Profit, invariants and repeatability

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

## The seam being traced

Keep both enterprises valid through the year and reconcile one combined NAV. A coexistence count
is not proof that the cross-domain flow changed production or cash, so this stage separates
*technical support* (does the machinery exist and stay valid?) from *economic result* (does the
persona make money?).

## Evidence matrix

| Step | Public tool / action | Registration / caller | Engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Combined NAV | `get_nav_breakdown`, end-of-run score | observability + scoring | `computeNav` folds cash, inventory, livestock, apiary, growing crops, perennials, structures, land, machinery, receivables, obligations, environmental buckets | `reconcileNavBreakdown` / `assertNavBreakdownReconciles` keep parts summing to the whole; both bases returned | NAV bucket basis labels | hay inventory and cattle herd land in `inventory` and `livestock`; forced basis applies 0.85 to both | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Night validation | automatic | `runTick` → `assertStateInvariants` (Night close) + summary tier every tick | none | hub checks forage, manure storage mass, amendment windows, livestock, field chemical state | a violation fails the phase with a subsystem-specific `TypeError` | - | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Bankruptcy | automatic | `bankruptcyReason` shared by snapshots, dispatcher, scoring | terminal outcome | fixed order: loan default, payment cascade, insolvency after 3 negative-NAV days, persistent negative cash after 5 days below -200,000 c at the line | `get_insolvency_status` | forced basis + `terminalSettlementPayout` | `src/farmbench/engine/scoring.ts#bankruptcyReason` | source-verified |
| Tick order | automatic | `createStandardSystems` + `runTick` | clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance | `assertSameSystemSet` rejects missing/extra; order frozen | - | - | `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Second cycle | same tools | - | - | perennial alfalfa can be cut again next year; annual cover must be replanted | same alerts | same | `src/farmbench/engine/forage.ts#forageFieldCutThisYear` | source-verified (design) |
| Reference economics | CLI `run` / reference artifact | - | - | committed artifact: all three published seeds unprofitable (-23,045,970 / -27,508,202 / -16,597,981 cents profit) | - | - | `docs/reference/scripted-year-baseline.json` via `validity-evidence.md` | committed-artifact |

## Technical support

The two enterprises coexist in one state, advance in the canonical order (agronomy before
livestock, apiary after livestock, finance last), and are validated by the same invariant hub at
Night close. Cross-domain writes reach the hub in the same tick they occur, and the optional
forage/manure seams return early when absent, so the standard opening stays valid. Source-level
technical support is **present**.

Two settlement defects and one NAV-valuation defect undermine it (see
[findings-and-fixes.md](findings-and-fixes.md)):

- **F-01** over-credits manure and soil N from cover grazing by the field-area factor - a nutrient
  mint that the invariant hub cannot detect because the values remain finite and non-negative.
- **F-02** double-books compost nitrogen on two schedules, so a field can receive more N than the
  amendment or manure record alone documents.
- **F-06** counts a baled forage cut as inventory while the untouched perennial stand keeps its
  full mark, so the combined NAV - the benchmark score - is overstated for a held bale.

## Economic result

**Not established.** No fixed-seed 365-day run was executed (operator did not authorize one, and no
model provider is available). The committed reference year is unprofitable on all three published
seeds, so there is no basis to assume the cattle+forage persona profits. The persona also carries
real acquisition costs - a beef herd (catalog purchase price 150,000 c/head), housing, a mower and a
baler (3,500,000 c new / 1,837,500 c used for the baler row) - against a 40-acre leased field and
10,000,000 c of opening cash. Whether one season can amortise that is exactly what a fixed-seed run
would have to measure.

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | Tools registered once; NAV buckets produced. |
| Reachable | Pass (source) with acquisition burden | See stage 1. |
| Executed | Not verified | No run. |
| Effective | Partial | Both enterprises reach NAV; F-01/F-02 distort nutrient truth. |
| Observable / recoverable | Pass (source) | Alerts, deadlines, refusal codes and enabling tools are published. |
| Settled / durable | Pass (source) for the hub and double-entry ledger; F-02 leaves two unreconciled N schedules and F-06 leaves the stand mark unreduced | invariants accept both because each record is internally valid. |
| Repeatable / economical | Not verified | No run; reference artifact unprofitable. |
