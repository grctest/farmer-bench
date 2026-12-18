# Stage 7 — Profit

**Stage verdict:** **Not verifiable as profitable (source-verified); runtime not re-probed.** Every relevant cash and NAV seam is wired once: filing fees, registration cost, haul freight/revenue, overflow fines, compost labour, soil nutrient effects and risk penalties. But a source-derived reconciliation shows the persona's opening state cannot exercise the volume-dependent parts of the loop, and no seed-1 or reference-year profitability claim is made. Technical support and economic viability are reported separately as required.

## Evidence matrix

| Gate | Public tool / exact schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | All stage-1..6 tools plus `get_nav_breakdown` (`*`), `get_finance` (`*`), `get_amendment_status` (`*`), `get_field_status` (`*`), `get_manure_applications` (`*`) | Single registrations; observability `get_nav_breakdown` order 6.6, finance reads phase `'*'` | Read handlers project engine truth | — | — | — | `get_nav_breakdown` publishes `manureFacilityNavCents`, `complianceLiabilityNavCents`, NAV bases | — | `tools/registry/observability.ts#get_nav_breakdown`, `engine/scoring.ts#computeNav/getNavBreakdown` | source-verified |
| Reachable | Profit reads always available; volume-dependent mutations gated by herd/storage as stages 3–5 | — | — | — | — | — | — | — | `tools/registry.ts#availableToolsForState` | source-verified |
| Executed | No dispatcher probe run; settlement paths wired in Night composer | — | — | Fees/fines/freight/cure labour post via `postLedgerEntry` inside handlers and Night wrappers | `settlementSweepsNight`, `advanceManureStorageNight`, `covenantsNight`, `inspectionLotteryNight`, `structuresWearNight` (every 30th day) | — | — | `postLedgerEntry` rejects unbalanced postings; `assertLedgerBalanced` in invariant pass | `engine/finance-system.ts#createFinanceSystem`, `engine/ledger.ts#postLedgerEntry` | source-verified |
| Effective | Fee/fine cost streams: initial 25,000c (+25,000c permit at ≥1,000 AU); annual 15c/AU min 1,500c cap 50,000c (beyond horizon); construction review 25,000c; MMP late 10% of fee cap 45,000c; overflow fine per kind once per episode; freight 185c/km/load; compost 4,200c/acre + 2h cure + owner hours; manure catalog price 2c/kg. Nutrient value: per-profile lb N/P/K → kg/ha, efficacy-scaled; yield via soil sufficiency | — | — | — | — | NAV folds `manureFacilityNavCents` (registration cost × condition) and `complianceLiabilityNavCents` (retained filing fees); soil N affects sufficiency/yield through `soil.nutrientSufficiency`/`agronomy` | — | `computeNav` holding + forced-liquidation bases; bankruptcy gate shares `bankruptcyReason` | `engine/manure-management.ts#MMP_*`, `engine/manure-storage.ts#MANURE_FACILITY_COST...`, `#MANURE_PROVISIONAL_CENTS_PER_KG`, `engine/soil-amendments.ts#AMENDMENT_PROFILES.compost`, `engine/scoring.ts#computeNav`, `engine/scoring-nav-helpers.ts` | source-verified |
| Observable/recoverable | `get_nav_breakdown` and `get_finance` disclose cash/NAV; `manage_manure status` discloses costs/hauls; notices name recovery tools; terminal NAV from scoring | — | — | — | — | — | — | — | `engine/scoring.ts#computeNav`, `tools/registry/compliance.ts` notices | source-verified |
| Settled/durable | Ledger balances and NAV survive ticks; filing fees re-enter NAV as liability until retention lapses; settled manure lot zero-value prevents double credit | — | — | — | — | `assertLedgerBalanced`, `assertManureStorageMassConservation`, `assertStateInvariants` | — | `postCappedLiabilityOnce`, `payOrAccrue` for cash-poor fines | `engine/ledger.ts`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable/economical | A second storage→application→compost cycle is code-reachable if mass exists; repeated guard paths fail safely. **Year-boundary:** massLedger/facilities persist across `yearIndex`; annual MMP cadence crosses the boundary but is out of horizon (MF-09) | — | — | — | — | — | — | — | `engine/manure-storage.ts#advanceManureStorageNight`, `engine/compliance.ts#sweepMmpDeadlines` | source-verified |

## Source-derived reconciliation (no runtime numbers claimed)

| Element | Source-derived value / rule | Effect |
|---|---|---|
| Opening CFO design AU | `facility_swine_finisher_small`: 1,000 head × 0.4 AU = **400 AU**; apiary yard ≈ 0 | Below 500 threshold at opening |
| Opening live herd | 60 layers × 0.025 kg/day = **1.5 kg/day** manure; `manureKg: 0` at open | No surplus to store/haul/compost |
| Storage AU needed | `MANURE_STORAGE_AU_PER_KG_CAPACITY = 1/25 = 0.04 AU/kg`; ~2,500 kg lagoon adds 100 AU → 500+ | Compliance reachable via `manage_manure register` (MF-06 resolved) |
| Storage registration cost | lagoon 0.8c/kg × 2,500 kg = **2,000c**; NAV carries same basis × condition | Cheap to cross threshold; NAV-neutral apart from filing fee |
| Initial MMP fee | **25,000c** (+25,000c construction permit only at ≥1,000 AU) | Real cash cost; NAV liability while retained |
| Annual MMP fee | 15c/AU (min 1,500, cap 50,000) — due in year 1+, **outside 365-day horizon** | Inert in scored season (MF-09) |
| Construction review | 25,000c once if filed ≥1,000 AU and no review after 90 days | Reachable in-year; recoverable via `file_report` |
| Overflow fine | per-kind `overflowFineCents`, once per episode (marks) | Cannot fire with 1.5 kg/day (MF-15) |
| Haul/sell revenue | 2c/kg catalog; 185c/km/load; 22,680 kg/load; caller sets `distanceKm` | Profitable at short distance; caller-controlled (MF-11) |
| Compost cost / N | 4,200c/acre + 2h cure labour + owner hours; 18 kg/ha slow N plus immediate manure N | Double N credit (MF-12); 365-day persistence keeps effect in-year |

**Verdict split:**
- **Technical support:** the full loop is registered, reachable in principle, executed by handlers/Night, effective on state, observable, settled and invariant-guarded. Runtime not re-probed, so no dispatcher-success claim.
- **Economic viability:** **not demonstrated and source-derived to be weak for this persona at opening.** MMP applicability is driven by a paper CFO with no live manure, while actual manure is 1.5 kg/day; the surplus-haul, overflow and compost-feedstock economics require buying a large herd (an expansion the persona disclaims). No seed-1 or reference-year profitability figure is asserted; generic reference profitability cannot substitute.

**Findings referenced:** MF-09 (High), MF-11 (Medium), MF-12 (Medium), MF-15 (High).
