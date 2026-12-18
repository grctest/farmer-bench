# Stage 2 — Annual settlement (`settleBiogasRevenue`)

**Verdict: partial.** The flat payment, once-per-year guard and uniquely id'd digestate lot are engine-live; the public readout publishes gross revenue as cash, and the once-key can be escaped by retiring and rebuilding on a different day in the same year.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|------|-----------------|---------------------|----------------|
| Public tool / action | `settle_biogas_revenue`, domain `markets`, action `settle_biogas_revenue`, phase `M/A/E`, no handler args. Description: "Collect one year of biogas contract revenue from an installed digester." | `diversification.ts:350-355` | source-verified |
| Schema / registration | Single registered entry, no args, provider-visible; phase `M/A/E`; no hidden availability predicate. | `registry.ts:844-905`, `:962-970`, `:1037-1088`; `diversification.ts:350-353` | source-verified |
| Handler | `result = settleBiogasRevenue(state, state.clock)`; on failure forwards code/data unchanged; on success spreads `result.data` then **overrides** `revenueCents = DIGESTER_ANNUAL_REVENUE_CENTS` and adds `flatCashCents = DIGESTER_ANNUAL_REVENUE_CENTS`, `digestateCoproductCents`, `coproductInventoryCents`. | `diversification.ts:356-378` (override at `:372-376`) | source-verified |
| Engine settlement | No digester → `PRECONDITION_FAILED` + `build_digester`. Once guard: `lastSettledYearIndex === clock.yearIndex` OR `hasLedgerOnceKey(biogasSettlementOnceKey)` → `ALREADY_SETTLED`. | `diversified-enterprises.ts:1259-1278`; once key `:516-521` | source-verified |
| Flat revenue | `annualRevenueCents = digester.annualRevenueCents` (1,000,000c); `BIOGAS_REVENUE_IS_FLAT = true`; feedstock only scales digestate (`DIGESTATE_KG_PER_HEAD_PER_SEASON = 10`). | `diversified-enterprises.ts:287`, `:291`, `:300`, `:1279-1282` | source-verified |
| Digestate lot mint | `digestateKg = max(1, head × 10)`; value 2c/kg; handling cost 1c/kg; `digestateLotId = DIGESTATE-${digester.id}-${clock.yearIndex}`; lot `{productId:'digestate', quantity, unit:'kg', valueCents}`. | `diversified-enterprises.ts:1280-1282`, `:1347`, `:1362-1371` | source-verified |
| Ledger postings (four) | (1) cash debit / other_income credit `annualRevenueCents` under `biogas-settlement:…:<year>`; (2) inventory debit / other_income credit `digestateValueCents`; (3) fertilizer debit / cash credit `digestateValueCents`; (4) fertilizer debit / cash credit `digestateCostCents`. | `diversified-enterprises.ts:1283-1346` | source-verified |
| Source-derived arithmetic (head = 100 gate minimum) | `digestateKg = 1,000`; `digestateValue = 2,000c`; `digestateCost = 1,000c`. Cash delta = 1,000,000 − 2,000 − 1,000 = **997,000c**. Engine `result.revenueCents = 999,000c` (`:1350`). Tool publishes `revenueCents = flatCashCents = 1,000,000c` — overstated by 3,000c vs cash, 1,000c vs engine. | `diversified-enterprises.ts:1280-1282`, `:1350`; `diversification.ts:372-373` | source-derived arithmetic (no runtime probe) |
| Persisted state | `finance.cashCents` from ledger; new inventory lot; `digester.lastSettledYearIndex = clock.yearIndex`. | `diversified-enterprises.ts:1373-1383` | source-verified |
| Scheduler / Night caller | None. Settlement is an explicit tool action; no Night sweep settles biogas. | only caller `diversification.ts:357` | source-verified |
| Observation / alert | `get_enterprise_status` publishes `settlementDueDay: 365`, `lastSettledYearIndex`, digestate lots, and `enablingTool` (`settle_biogas_revenue`). No Night alert named for biogas; observation sales slice is gated by `digesterNavDeltaCents() > 0`, which is never true at shipped constants (see F-09). | `diversification.ts:531-542`; `observe-views.ts:1790-1801` | source-verified |
| NAV | Digestate lot reaches the inventory bucket once (`collectRawSums` sums `lot.valueCents`); the 200,000c payable reaches obligations; cash is the ledger authority. | `scoring.ts:771-779`, `:836-837`, `:1032` | source-verified |
| Invariants | Dispatcher invariant sweep after commit; inventory lot id uniqueness (`assertUnique`) would reject a duplicate `DIGESTATE-…` id. | `dispatcher.ts:1618-1638`; `state/invariants.ts:1357-1377` | source-verified |
| Rejection codes | `PRECONDITION_FAILED`, `ALREADY_SETTLED`; both state-preserving. | `diversified-enterprises.ts:1265-1278` | source-verified |
| Due-day enforcement | **None** in the engine: `settleBiogasRevenue` never checks `clock.day`. The tool advertises `settlementDueDay: 365`. | `diversified-enterprises.ts:1259-1386`; `diversification.ts:531` | source-verified |

## Evidence matrix

| Claim | Verdict | Evidence |
|-------|---------|----------|
| Pays published flat annual amount once per year | Pass for a stable, unretired digester | `diversified-enterprises.ts:1272-1278`, `:1291` |
| Mints uniquely id'd digestate lot from recorded head | Pass for a single settlement | `:1280`, `:1347`, `:1365-1370` |
| Refuses a second settlement in the same year | Partial — only while the digester identity/install stamp is unchanged | `:1272-1278`; `:491-493` |
| Readout reports cash honestly | **Fail (F-01)** | `diversification.ts:372-373` vs `:1280-1282`, `:1350` |
| No caller-supplied price/quantity | Pass (tool takes no args) | `diversification.ts:350-357` |
| Observable due day is enforced | **Fail (F-06)** | `diversification.ts:531` vs `diversified-enterprises.ts:1259-1386` |
| Affordability of digestate debits | **Gap (F-07)** | `:1335-1346` no `INSUFFICIENT_FUNDS` guard |

## Resolved since prior audit

- "Digestate handling cost is the exported `DIGESTATE_HANDLING_COST_CENTS_PER_KG` authority" is confirmed live at `diversified-enterprises.ts:293` and consumed at `:1282`, `:1335-1346` (line numbers shifted from the historical lead's `:290`).
- The flat-revenue flag and separate coproduct value publication (`BIOGAS_REVENUE_IS_FLAT`, `digestateCoproductCents`) are present, addressing the historical "publishes flat cash and coproduct separately" intent — but the cash label is still wrong (F-01).

## Findings

F-01 (High), F-02 (High, shared with Stage 6), F-06 (Low), F-07 (Medium), F-08 (Low, advisory NAV delta). See [findings-and-fixes.md](findings-and-fixes.md).
