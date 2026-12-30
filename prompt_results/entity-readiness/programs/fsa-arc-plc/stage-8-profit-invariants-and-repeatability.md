# Stage 8 — Profit, invariants and repeatability

**Scope.** Reconcile a fixed-seed year for `arc_plc` through fees, compliance and the payment received, repeat a second season to prove eligibility and payment history persist, and report technical support and economics separately.

**Stage result: Partially functional** (the loop repeats and the ledger/invariants persist; the economics are not airtight because of FA-01/FA-02, and no runtime probe confirms execution).

**Evidence classes:** `source-verified` (all source paths and arithmetic). No `runtime-probed` claim; no fixed-seed dispatcher run was executed.

## Scenario fixed for reproducibility

- Seed: `farmbench` (default `OPENING_SEED`, `src/farmbench/engine/scenario.ts`).
- Ruleset: `standard` (`configId: 'standard'`).
- Opening state: `baseAcres { corn: 20, soybean: 16, winter_wheat: 4 }`, `aph { corn: 180, soybean: 55, winter_wheat: 65 }`, cash 10,000,000¢, operating line 5,000,000¢.
- Horizon: year 0 days 1–365, repeated into year 1 (730-day two-season check).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Election persists across years | `programs.ts#fsaElectionDayFor` (searches all years ≤ current) | source-verified | election remains valid in year 1 |
| Payment marker is year-scoped | `programs.ts#FSA_PAID_PREFIX` + `postFsaArcPlc` `paidKey` | source-verified | year 1 is a fresh claim |
| Acreage report required each year | `postFsaArcPlc` → `filedAcreageFor(apps, clock.yearIndex, crop)` | source-verified | year 1 needs its own report |
| Closure marker persists across years | `programs.ts#fsaDocumentClosureReady` | source-verified | **FA-05 (not year-scoped)** |
| No FSA fee for election/report/closure | `apply_grant` / `file_acreage_report` / `close_program_documents` handlers | source-verified | no ledger post except payment |
| Compliance evidence recorded | `file_acreage_report` → `complianceFiledKey('acreage_report', ...)` | source-verified | year-scoped |
| Invariants on programs seam | `invariants.ts` → `assertProgramsState` | source-verified | unique keys, finite non-negative funds |
| Ledger balanced and once-keyed | `ledger.ts#postLedgerEntry` | source-verified | debits == credits |
| NAV includes the payment | `scoring.ts` `computeNav` reads ledger cash | source-verified | cash increases by net payment |
| FSA receivable in NAV before day 215 | `fsaReceivableValuation` used only by read tools | source-verified | advisory only, no receivable asset posted |
| Repeat season works mechanically | `postFsaArcPlc` loop + year-scoped `fsa_paid` | source-verified | requires new year-1 report + closure semantics per FA-05 |

## One-year reconciliation (source-derived arithmetic)

For corn (`baseAcres = 20`, `aph = 180`, reference 442¢/bu), with no FSA fees:

- **PLC at spot 300¢/bu:**
  - `priceLoss = 442 − 300 = 142`
  - `gross = round(20 × 180 × 142 × 0.85) = 434,520¢`
  - `sequestration = round(434,520 × 0.057) = 24,768¢`
  - `net = 409,752¢` posted to cash debit / `gov_payments` credit, plus `fsa_paid:0:corn`.
- **ARC with a valid benchmark of 79,560¢/ac** (`180 × 442`):
  - `guarantee = 0.86 × 79,560 = 68,421.6`
  - `actualRevenue = 300 × 180 = 54,000`
  - `revenueLoss = 14,421.6`
  - `perAcre = min(14,421.6, 0.10 × 79,560 = 7,956) = 7,956`
  - `gross = round(7,956 × 20 × 0.85) = 135,252¢`
  - `net = 135,252 − round(135,252 × 0.057) = 127,543¢`
- The 12,500,000¢ cap is not binding at this acreage. Compliance recording (`filed:acreage_report`) is an evidence marker, not a fee in this path.
- No other FSA-specific cost (no application fee, no filing fee) is posted by these tools.

Reconciliation: **cash inflow = net payment only**; the only compliance trace is the filed-acreage marker; the only persisted payment markers are `fsa_paid:<year>:<crop>` and the ledger `onceKey`.

## Second-season repeatability

- The election is a flat application marker, never year-scoped, so `fsaEligibilityForState` and `postFsaArcPlc` continue to see it in year 1. `fsa_election_day:0:<crop>:<day>` remains ≤ the current year index, so `fsaElectionDayFor` continues returning a timely enrolment basis.
- `fsa_paid:0:corn` does not block year 1 (`paidKey` uses `clock.yearIndex = 1`).
- Year 1 does require a fresh `acreage_report:1:<crop>:<acres>:<day>` (the eligibility gate is year-scoped) and the spot check re-runs.
- Because the document-closure marker is not year-scoped (FA-05), year 1's document gate is already satisfied by year 0's `program_docs_closed:arc_plc`; an agent that never re-closes documents in year 1 still pays. That weakens the "close before pay" guarantee on repeats.
- Payment history survives in both `programsState.applications` (`fsa_paid:0:...`, `fsa_paid:1:...`) and the ledger once keys.

## Invariants and durability

- `assertProgramsState` (called by `assertStateInvariants` each tick) rejects duplicate application keys — so a malformed replay that duplicated `fsa_paid` or `acreage_report` would fail closed.
- `postLedgerEntry` enforces balanced entries and dedupes by `onceKey`; `finance.cashCents` is recomputed from the ledger account balance after posting.
- `fsa_paid` is registered in `NON_PROGRAM_PREFIXES` so it does not trip stacking conflict checks.
- No FSA receivable is added to NAV before day 215: `fsaReceivableValuation` is advisory and consumed only by `get_fsa_payment`; so NAV moves only when cash posts.

## Technical support vs economics (reported separately)

- **Technical support: adequate at source level.** All six tools (`apply_grant`, `file_acreage_report`, `close_program_documents`, `record_arc_benchmark`, `get_programs`, `get_fsa_payment`) are single-entry, provider-visible, non-placeholder, phase-reachable, and wire into the Night settlement; state persists across ticks and the tick invariants hold. The `fsa-arc-plc-night.test.ts` suite is committed coverage (not executed here).
- **Economics: not established by this audit.** The payment formula is deterministic and integer-cents, and at opening-scenario acreage the cap is non-binding; but ARC can be inflated by the caller-supplied benchmark price (FA-01) and the payment limit is applied per crop rather than per person (FA-02), so a fixed-seed economic result would not represent a fair program. No generic reference profitability and no single seed can establish entity profitability; a fixed-seed 365-day (and second-season) dispatcher run is still required to convert this source-derived reconciliation into a `runtime-probed` economic result.

