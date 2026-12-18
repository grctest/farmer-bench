# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the
next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Fines post once per filing/year | `compliance.ts#compliancePenalizedKey`/`#complianceMissingKey` (185–198); marker guard at 345, `apps.push(marker)` at 445; `postLedgerEntry` at 401–417 | source-verified |
| Inspection fine posts via payOrAccrue | `compliance-night.ts:63–77`; violation marked `inspected: true` at 93 so it is not redrawn | source-verified |
| Cash recomputed from ledger | `compliance.ts:421–424` and `compliance-night.ts:73–76` set `finance.cashCents = accountBalanceCents(ledger, 'cash')` | source-verified |
| Audit once per year | `compliance.ts#complianceAuditedKey` (464), guard at 485 | source-verified |
| MMP penalty once per due year | `compliance.ts#MMP_PENALTY_PREFIX` (580), guard at 648; construction review once via `CONSTRUCTION_REVIEW_PENALIZED_KEY` (596, 722) | source-verified |
| Standing survives tick | `reputation` is part of `FarmState` (types.ts:502); `tick.ts#runTick` returns `current` with all systems' state; `assertStateInvariants(current)` at 117 | source-verified |
| Standing validated every tick | `invariants.ts#assertStateInvariants` calls `assertReputation` at 194; `assertReputation` (invariants-community.ts 200–232) checks score 0..100 and integer counters | source-verified |
| Phase boundaries | compliance sweeps are Night-only (`finance-system.ts` guards `clock.phase !== 'night'` at 140–142); `file_report` accepts `M/A/E` | source-verified |
| Year boundaries | `complianceFiledDay` (compliance.ts 201–268) scopes acreage filings to `yearIndex`; markers include year (185–198, 464, 580) | source-verified |
| Scoring includes cash/fines, not regulator bucket | `scoring.ts#scoreFarmRun`/`#computeNav` read `cashCents` and obligations (837); neighbour standing priced at 629–650, landlord at 655–659; no `COUNTERPARTY.regulator` NAV bucket | source-verified |
| Dedup backstop silently dropped | `reputation.ts#adjustReputation` returns `reputation: { counterparties: ... }` (240–248), discarding `violationMarks`; `recordViolationReputation` re-adds only the current kind (291–299) | source-verified |
| Cross-night order wipes marks | `finance-system.ts`: `inspectionLotteryNight` at 175, `settlementSweepsNight` at 183; `lending-night.ts`: sweeps at 120/125/126 — later regulator writes strip earlier `violationMarks` | source-verified |

## Complete trace

- **Public tool/action + schema:** `file_report` (synchronous filing marker), `get_reputation`
  / `observation.regulatorStanding` (durable reads). No tool posts cash directly for a regulator
  violation; the Night does.
- **Registration and availability predicate:** see 02/03. No second registration writes reputation.
- **Handler:** `compliance.ts#file_report.invoke`, `#sweepComplianceFilings`, `#auditComplianceFilings`,
  `#sweepMmpDeadlines`, `compliance-night.ts#inspectionLotteryNight`, `reputation.ts#adjustReputation`.
- **Engine mutation:** ledger `fines`/`cash` postings; `state.reputation` score and counters;
  `state.programsState.applications` year-scoped markers; `state.extendedSystems.compliance.violations`.
- **Scheduler/Night caller:** `createFinanceSystem` (finance-system.ts 159–192) and
  `settlementSweepsNight` (lending-night.ts 120–126). Order is hash order and is documented as such
  in `lat.md/finance-night.md`.
- **Persisted state and invariants:** `FarmState` sections above; `assertStateInvariants` each tick
  (tick.ts 117); `assertSummaryInvariants` each phase (tick.ts 109).
- **Observation/alert:** `NOTICE-COMPLIANCE-*`, `NOTICE-INSPECTION-*`; standing view and
  `get_reputation` read the persisted score on demand.
- **Ledger/NAV settlement:** cash debits lower holding NAV through `cashCents`; no separate
  regulator NAV bucket, consistent with the module header "Nothing here is valued into NAV; it
  only changes prices, terms and access" (reputation.ts 1–5). Forced-liquidation basis uses
  `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`; regulator has no dedicated line.
- **Exact source symbols:** `postLedgerEntry`, `accountBalanceCents`, `compliancePenalizedKey`,
  `complianceAuditedKey`, `assertReputation`, `assertStateInvariants`, `scoreFarmRun`,
  `settlementSweepsNight`, `adjustReputation`, `recordViolationReputation`.

## Assessment

**Pass with defect.** Settlements post once via year-scoped markers, cash is recomputed from the
ledger, violations are marked inspected, and reputation state plus invariants survive tick/phase/
year boundaries. Scoring correctly includes the cash impact of fines and excludes a fabricated
regulator NAV bucket. The defect is **REG-03 (Medium)**: `adjustReputation` replaces the whole
`state.reputation` object with only `counterparties`, silently discarding `violationMarks` on any
regulator write; `recordViolationReputation` re-adds only its own kind. In the Night order, the
inspection mark is wiped by the compliance sweep, the audit mark by the MMP late write, so the
advertised one-hit-per-violation backstop does not persist. Primary dedup still holds via the
`apps` markers, so this is a weakened backstop rather than a money-mint.

## Resolved since prior audit

- "Standing and effects survive the tick" — verified via `assertReputation` integration and
  immutable `FarmState` replacement (tick.ts 98–119).
- "Double-count is avoided" — the *primary* `apps`-marker mechanism is intact; REG-03 is a
  distinct, newly identified weakness in the secondary `violationMarks` seam.
