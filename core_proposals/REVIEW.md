# Review of the core proposals

This reviews `core_proposals/01-08` (603 engine-change items from `gameplay_ux_reports/CORE_BACKLOG.json`)
against current source, `lat.md/` and the audit corpus in `prompt_results/`.
Every item should be re-verified before work: two of the first premises checked were already stale.

## Verdict

**Proceed**, but as a verified, deduplicated, dependency-ordered programme - not as 603
independent tickets. Roughly two-thirds are `[exposure]` (cheap, low risk), and a large share are
already satisfied or narrowed by this session's remediation: futures settlement, zoned harvest
parity, energy NAV/decommission, term-loan lifecycle, distress gates, MMP capacity, poultry
batch lifecycle, storage-quality cascade and lot-price authority.

Value concentrates in three places: the observation contract (doc 08), settlement/NAV authority
(doc 01), and the asset-service/watch layer (doc 05).

## Verify-first evidence

| Claim | Check | Result |
|---|---|---|
| P-06-1: `cut_flowers` is not a work-order operation | `scheduler/work-orders.ts:93`, `capacity.ts:186`, `index.ts:267` | **Stale** - it is registered with capacity and a `flower_cutter` specialty |
| P-08-2: redaction strips seedbank | `src/_elysia/app/src/sessions/observation.ts:64` (`redactSeeds` drops any key containing "seed") | **Confirmed live** |
| P-05-4: silo heating assumes 25 C | `market-system.ts:457`, `observability.ts:232` (`PROVISIONAL_WARM_GRAIN_TEMP_C`) | **Confirmed** |
| P-02-4: moisture-discount helper may not settle | `harvest.ts:300` preview vs `elevator.ts:638` cash path | **Confirmed preview-only** - label advisory |
| P-02-2: harvest summary is not persisted | no `harvestSummary` symbol in source | **Confirmed open** |
| P-01-1: lien enforcement | `LIEN_LOCK_MODE = 'memo_only'` (`transaction-friction.ts:376`) | **Product decision pending** |

## Per-document review

### 01 - Settlement and credit

| Proposal | Verdict | Notes |
|---|---|---|
| P-01-1 Lien-aware sale gate | Proceed, narrowed | Decide memo vs hard block first (`docs/authorities.md` DECISION row). Build the query from the existing lien guard and enforce it inside the canonical sale path, not per outlet; badge and guard must call one function. |
| P-01-2 One NAV authority | Proceed | Narrow to residual buckets (decommission NAV and auction marks are fixed). Version the scoring change and compare a golden run; test that a pledged lot never counts twice. |
| P-01-3 Structured credit refusals | Merge into P-01-1/W4.2 | Largely delivered by the enabling-tool baseline; use the existing `data.enablingTool` convention. |
| P-01-4 Lending desk | Proceed partially | Do per-position P&L/margin floor and persisted deferral count. Deferral belongs on `TermLoanState`, not a parallel record. Defer the persisted farm-plan document. |
| P-01-5 Exactly-once Night posting | Proceed - highest value | Same root as the audit corpus's settlement-mint class; fold into the wider once-key migration (only 4 engine files use once keys today) with a Night replay test. |
| P-01-6 Leases | Proceed 1-2, decide 3 | Payoff-gated release test and crop-share Night line item are real. Soil-improvement compensation: propose explicitly not modelled and say so. Verify the four-season history bound rather than rebuilding it. |
| P-01-7 Programs | Proceed | Small; ensure a rejected spot check cannot double-post. |
| P-01-8 Insurance dates | Proceed | Remove legacy date constants from UI reads; assert the Night posting uses the persisted policy year. |
| P-01-9 Scoring boards | Proceed | Small server-side tag; low risk. |

### 02 - Crops, weather, agronomy, drying

| Proposal | Verdict | Notes |
|---|---|---|
| P-02-1 Explain block | Proceed, strictly bounded | Values must come from the settlement path (assert equality), carry `advisoryOnly`, respect redaction/observability, never enter settlement. |
| P-02-2 Harvest summary across the year boundary | Proceed | Idempotent write per field/crop-year, bounded retention, derived not a new authority. |
| P-02-3 Weather uncertainty display | Proceed | Cheap; forbid UI-computed forecasts with a test. |
| P-02-4 Drying batch state | Proceed | Persist a bounded queue written by `dry_batch` and the Night controller; label the moisture-discount helper advisory (preview only); show post-bale moisture since no pre-bale verb exists. |
| P-02-5 Pest provisional labels | Proceed | Enforce "provisional never settles" with a test. |
| P-02-6 Perennial bearing gates | Proceed | Show bears-in-N-years vs run horizon. |
| P-02-7 Futures settlement integrity | Mostly done | F10-01/02/04 fixed and exchange fees added. Narrow to the mark+liquidation balance test and documenting no physical delivery. |

### 03 - Machinery, labour, contractors

| Proposal | Verdict | Notes |
|---|---|---|
| P-03-1 Implement-governed pace explained | Proceed | Use the unified capacity resolution (`capacityTruthView.dispatchSlots`) as the label source. |
| P-03-2 Repair/auction quote authority | Proceed | Persist resume-on-repair work-order ids with the repair job; once-key the settlement; assert quote-before equals posting-after. |
| P-03-3 Per-attachment economics | Proceed | Actuals only; no payback promise. |
| P-03-4 Crew pools and labour-hour truth | Proceed partially | Document pools and owner-hours; move the flower per-cut labour posting (B451) to the flowers work. |
| P-03-5 Payroll/safety/welfare | Proceed | No new math; link each standing delta to its incident. |
| P-03-6 Contractor honesty | Proceed | State what is not modelled; conflict nudge never blocks. |

### 04 - Livestock and wildlife

| Proposal | Verdict | Notes |
|---|---|---|
| P-04-1 Typed herd detail | Proceed | Pure projection; include the withdrawal clock and poultry batch list; test redaction. |
| P-04-2 Treatment -> withdrawal -> residue chain | Proceed | `saleGateForHerd` is the authority; lineage on the lot passport; do not duplicate treatment records. |
| P-04-3 Guided lifecycle verbs | Proceed carefully | Map each guided verb to a real tool in a test; pickup scheduling preferably UI over work orders; otherwise label unavailable. |
| P-04-4 Genetics direction | Proceed | Arrows only; carryover only if persisted. |
| P-04-5 Predation recovery | Proceed | Recovery must use the engine transition; test that it cannot mint animals. |
| P-04-6 Wildlife settlement into lots | Proceed | Same damage number in the lot and the harvest summary. |

### 05 - Infrastructure, power, water, storage, sensors, automation

| Proposal | Verdict | Notes |
|---|---|---|
| P-05-1 Unified asset watch list | Proceed, after P-03-1 | Derive from persisted work-order pause/binding records; never re-derive gating. |
| P-05-2 Power continuity | Proceed | Reserve hours from the power system's own load calculation; the export meter is once-keyed per year. |
| P-05-3 Water service status | Proceed | Pure projection; every rejection code needs a sentence; displayed flow is the engine's. |
| P-05-4 Storage intake and assumptions | Proceed | Label the heating estimate and read the lot's grain temperature when available; structured configure-before-bind refusal with an enabling tool. |
| P-05-5 Manure rules displayed | Proceed | Render the application-constraints values; plan requirement is a server answer. |
| P-05-6 Sensor confidence and advice tracking | Proceed | Outcome correlation from engine records; no UI-computed accuracy. |
| P-05-7 Automation rules as assets | Proceed | Read-only projection; keep the camera's notice-only effect labelled. |

### 06 - Flowers and processing

| Proposal | Verdict | Notes |
|---|---|---|
| P-06-1 Cutting as a schedulable crew job | Narrow - premise stale | Already an operation; verify bind -> complete -> labour posted exactly once and fix the residual. |
| P-06-2 Flower economic view with provenance | Proceed | Every cent traces to a ledger posting id; total equals the stack; record outlet-block granularity. |
| P-06-3 Night settlement to Inbox/Deadline | Proceed | Delivery only; bound and dedupe through the capped notice pipeline. |
| P-06-4 Processing batch ids/spoilage | Proceed | Engine-persisted ids and shelf life; no UI minting. |

### 07 - Markets, compliance, competition

| Proposal | Verdict | Notes |
|---|---|---|
| P-07-1 Market notices | Proceed | Enter the same capped, sorted notice list; dedupe per day. |
| P-07-2 Compliance gates surfaced | Proceed | Card from engine records; reuse the enabling-tools baseline. |
| P-07-3 Competition reporting | Proceed | "Engine reported" basis; no UI-computed neighbour profit. |
| P-07-4 Input market honesty | Proceed | Quote equals `supplierQuotedUnitPriceCents` in a test; pH/lime warns unless the engine blocks; persisted end dates for year-crossing durations. |

### 08 - Observation and facade

| Proposal | Verdict | Notes |
|---|---|---|
| P-08-1 Publish-or-say-no | Proceed first | Record the three-way answer per item in a machine-readable table (`docs/observation-contract.md`) so the UI team has a definitive list and tests can assert it. |
| P-08-2 Narrow seed redaction | Proceed - confirmed live | Allowlist RNG-seed paths; the test must assert the real run seed never appears and seedbank survives. |
| P-08-3 Uniform basis labels | Proceed | Model on `advisoryProjection`/`assertForecastNotSettlementInput`; walk-the-observation test asserts settlement never reads an advisory value. |

## Cross-cutting recommendations

1. **Verify first.** Make "re-verify against lat.md + source, mark stale/done" step 0 of every batch.
2. **One registry.** Fold the B-ids into `docs/issue-registry.md` under root ids so one defect is not fixed twice under two names.
3. **Deduplicate at intake** (B548, B600, B681/B684, B497, B535/B539 appear in several docs).
4. **`[exposure]` needs tests too**: redaction/observability and "no UI computation" tests.
5. **`[state]` needs three guards**: additive-optional state (old saves load), once-keyed writes, an invariant that fails a seeded corruption.
6. **Version every scored change**: golden run before/after.
7. **Advisory discipline**: provisional values carry labels and a test that they never settle.
8. **Re-hunt low-confidence module attributions** before opening files.
9. **Real defects outrank capability gaps** where they overlap (the audit corpus found mints/crashes the backlog does not mention).
10. **Decide lien enforcement mode now** - it blocks P-01-1 and reports assume different answers.

## Suggested sequencing

```
Wave A - contract first (exposure, unblocks the UI):
  P-08-1 -> P-08-3 -> P-08-2 -> P-02-1/3/5/6 -> P-05-3/5/6/7 -> P-07-3/4
Wave B - settlement authority (state, guarded):
  lien decision -> P-01-1 -> P-01-5 -> P-01-2 -> P-01-3/8/9 -> P-02-2/7
Wave C - enterprise state:
  P-03-1 -> P-05-1 -> P-05-2 -> P-01-4/6/7 -> P-02-4 -> P-03-2/4
Wave D - livestock and flowers:
  P-04-1 -> P-04-2 -> P-04-3/5 -> P-04-6 -> P-06-2 -> P-06-1 (re-scoped) -> P-06-3/4 -> P-07-1/2
```

Wave A is the highest value per unit effort and makes B-D honest. Wave B carries the money risk
and needs the invariant harness.
