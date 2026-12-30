# Stage 12 — Profit, invariants and repeatability

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | `runTick` runs the 16 canonical systems and asserts summary invariants every tick, full hub Night | source-verified | `engine/tick.ts#runTick`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER` | Pass |
| Exposed | `postLedgerEntry` is the single ledger writer; settlement paths are once-keyed | source-verified | `engine/ledger.ts#postLedgerEntry`; path-specific once keys | Pass |
| Exposed | `scoreFarmRun` prices livestock NAV, weaned premium, manure facility and filings | source-verified | `engine/scoring.ts` (`livestock`, `herdConditionCents`, `manureFacilityNavCents`) | Pass |
| Executed | `assertStateInvariants` includes `assertLivestock`, predation, care ledgers, ledger, scheduled items, manure storage | source-verified | `state/invariants.ts#assertStateInvariants` | Pass |
| Executed | Pen/carcass receivable and NAV survive a tick and year boundary: scheduled `processing` items carry dueYearIndex; herds persist on `FarmState.livestock` | source-verified | `processorPickupFromSale`; `finance-night`; `FarmState` | Pass |
| Executed | `buyLivestock`→ feed → tick → sale loop is repeatable: a second pen can be added after selling (herd removed when head 0) | source-verified | `buyLivestock`; `removeHeadAndValue` | Pass (by construction) |
| Executed | Alias resolution repeatability (`beef_feedlot`) | source-verified | `SPECIES_ID_ALIASES` | **Fail — FL-01** |
| Executed | Phase sequence repeatability | source-verified | `cattlePhaseForAgeDays` | **Fail — FL-03** |
| Executed | Guard paths fail safely: over-capacity, unfunded, withdrawal, grass-only grade, NOT_READY | source-verified | `buyLivestock`; `saleGateForHerd`; `beefCarcassGrade`; `markets.ts` | Pass (except FL-02 outlet) |
| Settled | Cash/receivables settle once, NAV posts once, invariants stable across re-tick | source-verified | `postLedgerEntry` once keys; `assertStateInvariants` | Pass (source) |
| Effective | Technical support and economic viability reported separately | source-verified | — | See below |
| Runtime | Fixed-seed 365-day dispatch run to terminal state | not re-probed | — | Not verified |

## Trace

- Tick: `runTick(state, systems, context, expected)` → `advancePhase` →
  systems in `CANONICAL_SYSTEM_ORDER` → `assertSummaryInvariants` and (Night /
  validate) full `assertStateInvariants`.
- Settlement: `send_to_processing` books a `processing` receivable via
  `processorPickupFromSale`, `postLedgerEntry` for sale proceeds; Night
  `finance` pays the receivable once; `sellLivestockProduct` posts the lot sale
  once.
- Scoring: `scoreFarmRun` computes `livestock` (via `livestockNavValueCents`),
  `herdConditionCents`, `manureFacilityNavCents`, and records them in NAV.
- Guard/recovery: `buyLivestock` over-cap/unfunded; `livestockSaleGate`
  (withdrawal/quarantine/standstill); `beefCarcassGrade` (grass-only → standard);
  `cullClassForHerd` + markets `NOT_READY`.

## Technical support vs economic viability

- **Technical support:** mostly supported; the core loop is wired end to end.
  Blocking/high defects remain (FL-01 alias, FL-02 outlet basis, FL-03 phase
  bands) plus two medium (FL-04 disclosure, FL-05 pen condition) and low items.
- **Economic viability:** not re-probed. Source arithmetic for a fully-fed
  60-head pen: 380→650 kg is reached at ~day 162 at 10 kg/head/day and FCR 6;
  carcass at 650 kg is ~888.5 lb/head → ~186,585¢/head prime (60 ≈ 11.2M¢)
  against feeder cost 7.2M¢, feed ~3.24M¢ (108 t at 30¢/kg nominal), plus
  water/labor/vet/manure/transport/mortality — a thin positive margin on paper,
  and grant no-runtime claim. Choosing the CFO confinement barn at 60 head
  trivially triggers MMP (>500 AU from the 600-AU design facility), an
  unbudgeted compliance cost.

## Verdict

**Partially functional** — settlement, invariants and scoring are present; a
fixed-seed 365-day probe was not authorised and the open High findings block a
"fully functional" claim.
