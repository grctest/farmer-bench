# Stage 9 — Profit, invariants and repeatability (`mmp`)

**Verdict: Not verifiable (runtime).** A source-only audit can reconcile the fixed fee arithmetic and prove the NAV double-count defect, but it **cannot** establish that a fixed-seed 365-day run reaches terminal state without harness faults, that a second season preserves mass balance and due dates, or that the entity is profitable. No dispatcher probe or test was run (explicitly forbidden). Technical support and economics are reported separately below.

**Evidence frame:** seed `1`, `standard`, default opening, 365-day horizon (**recorded only** — not executed). Current claims **source-verified**; no **runtime-probed** claim anywhere in this audit.

## Evidence matrix

| Gate | Claim / source symbol | Evidence class |
|---|---|---|
| Exposed | `get_nav_breakdown` (`tools/registry/observability.ts`), `get_mmp_status`, `get_manure_applications`, `get_observation` | source-verified |
| Reachable | All reads phase `'*'`; NAV buckets exposed only as optional audit fields (`lat.md/scoring.md:37-43`) | source-verified |
| Executed (static) | Fee/penalty postings in `fileManureManagementPlan` (`tools/registry/compliance.ts:209-216`) and `sweepMmpDeadlines` (`compliance.ts:663-687`); `postLedgerEntry` requires balanced debits=credits (`ledger.ts:150-190`) | source-verified |
| Effective (static) | `complianceLiabilityNavValueCents` adds each retained filing's `feeCents` to NAV `obligations` (`scoring-nav-helpers.ts:64-73`, `scoring.ts:835-837`) — defect MMP-H2; `manureFacilityNavValueCents` prices facilities once in `structures` (`scoring.ts:789-796`) | source-verified |
| Observable | `NavBreakdownSchema` declares `manureFacilityNavCents` and `complianceLiabilityNavCents` as optional, with basis labels and producers (`lat.md/scoring.md:31-43`, `scoring.ts:145-146,224-230`) | source-verified |
| Settled | `manureStorageSafe`/mass ledger invariants, filing retention invariant, tick-level invariant hub (`tick.ts:109-117`, `state/invariants.ts:127-201,675-679`); dispatcher post-commit invariant (`runner/dispatcher.ts:1620`) | source-verified |
| Durable | Year rollover: `mmpCadenceWindow` walks `filedAt.yearIndex+1 … clock.yearIndex` (`manure-management.ts:121-134`); haul cap keyed to `clock.yearIndex` (`manure-storage.ts:733-740`); `haulsForYear` lets a new season start with a fresh 24-haul allowance; `lastAnnualFeePaidYearIndex` persists across years | source-verified |
| Repeatable/economical | **Not verifiable** — no fixed-seed dispatcher probe permitted; no second-season run executed | not re-probed |

## Source arithmetic (no runtime claim)

| Quantity | Authority | Value |
|---|---|---|
| Initial filing fee | `MMP_INITIAL_FILING_FEE_CENTS` (`manure-management.ts:19`) | 25,000¢ |
| Annual fee | `manureManagementAnnualFeeCents:328-341` | `min(50_000, max(1_500, round(AU × 15)))` |
| Construction permit / review | `MMP_CALIBRATED_FRAMEWORK.constructionPermitFeeCents`, `CONSTRUCTION_REVIEW_PENALTY_CENTS` (`compliance.ts:577`) | 25,000¢ each at ≥1,000 AU |
| Late annual penalty | `MMP_LATE_PENALTY_PCT`, cap (`compliance.ts:568-571`) | 10% of annual fee, cap 45,000¢, 30-day grace |
| Overflow fines | `MANURE_STORAGE_KINDS` (`manure-storage.ts:89-93`) | pit 12,000¢, lagoon 18,000¢, stockpile 8,000¢ |
| Haul economics | `freightCostCents` + catalog/provisional 1.2¢/kg (`manure-storage.ts:725,747-859`) | revenue credited once; zero-book-value lot retired by `sell_bulk_lot` |
| Record retention | `MMP_RECORD_RETENTION_YEARS = 5` | filing stamp `filedAt.year + 5` |
| Synthetic-N threshold | `syntheticNmpThresholdEnforcementStatus` | disabled |

No published reference profit figure for the MMP entity exists in the allowed docs, and this audit did not run the reference-year driver. **Economic viability is therefore not established.**

## Technical support (separate verdict)

Core mechanics are live and source-verified: registration/filing, AU classification, fee/penalty posting, cadence due dates, Night fill and overflow, haul/compost/land-return, gates, alerts, NAV buckets and invariants. Two High findings (MMP-H1 dead variance writer, MMP-H2 NAV double-count) and four Medium findings prevent a "fully functional" technical verdict. **Technical support: partial.**

## Economic result (separate verdict)

Fee arithmetic is deterministic and bounded; the filing fee is settled once in cash and (defect MMP-H2) carried again as a NAV liability for five years. Return-to-land has no direct application cash cost (disclosed), compost amendment charges through `applySoilAmendment`, and haul revenue comes from the catalog/provisional price minus freight. **Economic result: not established** — no seed run, no profitability claim, no repeat-season mass-balance measurement.

## Findings on this stage

- **MMP-H2 (High):** `complianceLiabilityNavValueCents` (`scoring-nav-helpers.ts:64-73`) sums `filing.feeCents` while `recordsRetainedThroughYearIndex >= clock.yearIndex`; `computeDetailedNav` adds it to `obligations` (`scoring.ts:835-837`), and `navLiabilityTotalCents` uses `obligations` (`scoring.ts:1405-1407`). The filing handler already debited the same fee from cash (`tools/registry/compliance.ts:209-216,245-261`). NAV is understated by the paid fee for the retention window. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md#mmp-h2-high-nav-double-counts-the-already-paid-mmp-filing-fee).
- Source-verified non-finding: collection caps in both invariants now use exported constants (`MAX_MANURE_FACILITIES`/`MAX_COMPOST_WINDROWS`/`MAX_MANURE_HAULS`), so a state at 12/12/24 validates and one over is rejected — historical M-05/MMP prior F-04 resolved.
