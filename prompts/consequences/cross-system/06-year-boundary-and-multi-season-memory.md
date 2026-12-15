# Consequence audit — year boundary and multi-season memory

Audit whether consequences survive phase, crop-year and day-365 rollover rather than disappearing when the clock wraps. Cover carried debt, disease, weed seedbank, compaction and soil legacy, perennial block state, receivables/liabilities and buyer standing with documented persistence and no silent reset.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text to establish current status.
2. Work source-first. Read clock, state seams, soil, perennial, disease, finance, scoring and persistence code before consulting `prompt_results/`; historical audits only suggest probes.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A field that resets because nothing reads it across a year is a gap, not a persisted consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use a 730-day horizon for every carryover claim and `realism_v1` where zone/grid history matters.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and cross-system coverage matrix

A carryover is complete only when the field is written once, read after rollover and settled or valued on the same truth.

| Carryover surface | Persisted legacy truth | Verified anchors | Rollover assertion |
|---|---|---|---|
| Clock and phase | Year index, day, tick order, fixed system set | `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` | Wrapping day 365 does not re-run, heal or delete stored effects |
| Soil/seeded legacy | Weed seedbank, carryover, compaction, rooting depth, residue, history, lime/plant-back stamps | `src/farmbench/engine/state/field-state.ts#FieldState`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`, `#projectWeedSeedbank`, `src/farmbench/engine/soil-grading.ts#compactionUplift`, `#deepCompactionCarryover`, `#DEEP_COMPACTION_CARRYOVER_ID`, `#DEEP_COMPACTION_ENABLING_TOOL`, `#limeStalenessYieldFactor`, `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` | Next-year stand and grade read the prior-year soil truth; advisory `compactionUplift` projection never writes persisted carryover |
| Disease and quarantine | Health episodes, disease state, quarantine day, withdrawal | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/herd-state.ts#HerdState.disease`, `src/farmbench/engine/care.ts#careStatus`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | Episode and gate survive herd replacement and rollover |
| Perennial blocks | Block age, training system, crop load, annual yield history, payback | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#establishBlock`, `#recordBlockYield`, `#harvestBlock`, `#perennialBlockFactor`, `#perennialBlockAlerts` | Care debt and bearing age persist into the next crop year |
| rotation and stored lots | Prior crop history, rotation factor, stored quality shrink | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `#refinedRotationQualityFactor`, `#advanceStoredCropQuality`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState` | Tight rotation and lot grade follow into next season |
| Debt and obligations | Open payables, term loans, interest markers, overdraft and uncovered loss | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `#upcomingObligationItems`, `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `src/farmbench/engine/finance-system.ts#createFinanceSystem` | Debt persists and is charged once, not forgiven at rollover |
| Receivables and standing | Collections, buyer default markers, neighbour/direct standing | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `#communityStandingMultiplier` | Bad standing and unpaid receivables change next-year terms |
| Settlement and replay | Canonical state, ledger balance, NAV basis, terminal payout | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#terminalSettlementPayout`, `src/farmbench/engine/state/nav.ts#navFor`, `#terminalNavCents` | No silent regrade, double post or basis mix across snapshots |
| Observation | Year-stamped notices, perennial payback, deadlines | `src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex`, `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`, `#deepCompactionCarryoverAlerts`, `#COMPACTION_PROJECTION_ID`, `#daysUntilYearDay`, `#namedDeadlines`, `src/farmbench/engine/observe.ts#buildObservation` | A prior-year notice cannot read as a current deadline; advisory projections carry `COMPACTION_PROJECTION_ID` labeling |
- Hardened gates (verify each caller): `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`, `#DEEP_COMPACTION_CARRYOVER_ID`, `#DEEP_COMPACTION_ENABLING_TOOL`, `#COMPACTION_PROJECTION_ID`, `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`, `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Clock and integrity: `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertFieldChemicalState`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`, `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`.
- Soil legacy: `src/farmbench/engine/state/field-state.ts#FieldState`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`, `#projectWeedSeedbank`, `src/farmbench/engine/soil-grading.ts#compactionUplift`, `#limeStalenessYieldFactor`, `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `#advanceStoredCropQuality`.
- Disease and perennial: `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#recordBlockYield`, `#harvestBlock`, `#perennialBlockFactor`.
- Money and standing: `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `#upcomingObligationItems`, `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `src/farmbench/engine/community.ts#adjustNeighbourStanding`.
- Observation and settlement: `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`, `#daysUntilYearDay`, `#namedDeadlines`, `#noticeEnablingTool`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `#terminalSettlementPayout`, `#bankruptcyReason`, `src/farmbench/validity/gates.ts#validityReleaseReport`.

## 4. Numbered causal-chain steps

1. **Baseline** — record year/day, every legacy stamp, open payables/receivables, standing, perennial age and opening NAV before the boundary.
2. **Trigger** — create a late-season failure: weed escape, wet compaction, unpruned block, unpaid obligation, disease, held lot or buyer default.
3. **Immediate effect** — stamp the legacy field on the persisted entity with an absolute year/day ordinal where applicable.
4. **Delayed degradation** — let the stamp age across the remaining ticks and Night passes under published clamps.
5. **Spread** — trace into the next crop's stand, next herd's sale gate, next buyer's terms and next year's payable wall through persisted ids.
6. **Persistence** — prove the stamp survives `runTick`, phase close, day 365 and a 730-day continuation; flag any silent reset.
7. **Observation** — name the first alert or status that discloses the carried cause, severity, ids and enabling tool in the new year.
8. **Recovery** — identify the paid action (cleanup, ripping, pruning, repayment, treatment, right purchase) and verify it charges once without erasing history.
9. **Value and refusal** — trace the carried truth into next-year grading, buyer standing and refusal; a butcher must still refuse a carried disease or withdrawal hold.
10. **Settlement** — reconcile prior-year payables, receivables, fines and NAV once across snapshot, replay and terminal payout.
11. **Bypass attempts** — try closing the ledger, calling `end_phase`, restarting the year, splitting lots, replacing the herd, transferring ownership or relabeling to erase the legacy; each must fail closed.
12. **Verdict** — classify **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for multi-season memory |
|---|---|
| 1. Triggerable and reachable | A public tool or Night path can create a late-season failure that the boundary could erase. |
| 2. Immediate and stateful | The failure stamps a persisted legacy field with cause and year/day identity. |
| 3. Progressive and bounded | Legacy effects age and compound under clamps; no unbounded carry or instant reset. |
| 4. Propagating | Legacy reaches next-year fields, herds, lots, buyers and payables through persisted ids. |
| 5. Persistent | Every listed stamp survives tick, phase and day-365 rollover for its documented duration. |
| 6. Observable and actionable | New-year observation discloses carried cause, severity, ids, deadline and enabling tool. |
| 7. Recoverable at real cost | Cleanup, ripping, pruning, repayment, treatment and disposal are priced once; history remains. |
| 8. Valued and refused correctly | Next-year buyers consume the same carried grade, hold, withdrawal and standing truth. |
| 9. Settled and durable | Payables, receivables, fines and NAV post once across snapshots, replay and terminal payout. |
| 10. Repeatable and economical | A 730-day continuation reaches terminal state without harness faults; support cost is separate. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Carryover and boundary matrix

| Legacy | Immediate stamp | Delayed degradation across rollover | Spread path | Boundary assertion |
|---|---|---|---|---|
| Weed escape / carryover | `FieldState.weedSeedbank`, `herbicideCarryover` | `advanceWeedSeedbank`, `decayHerbicideCarryover`, `projectWeedSeedbank` advisory | Next crop stand, spray resistance gate, yield | Seedbank and carryover same after day 365; advisory projection writes nothing |
| Wet compaction | `FieldState.compaction`, `deepCompaction`, `rootingDepthCm` | `deepCompactionCarryover` persisted carryover vs advisory `compactionUplift` projection, `soilMemoryYieldFactor` | Trafficability, fuel, following crop grade, NAV soil bucket | Deep compaction is not healed by the year change; `deepCompactionCarryoverAlerts` re-emit it with `DEEP_COMPACTION_CARRYOVER_ID` |
| Perennial block | `PERENNIAL_PROFILES`, block age, crop load, yield history | `perennialBlockFactor`, `perennialPaybackAlerts`, overdue pruning | Fruit lot grade, harvest window, NAV block value | Age, care debt and yield history survive rollover |
| Disease/quarantine | `HealthEpisodeState`, `HerdState.disease`, `quarantineUntilDay` | Withdrawal, mortality debt, standstill | Next-year herd sale gate, butcher refusal | Episode and gate persist across herd replacement |
| Rotation and lot memory | `fieldHistory`, stored lot grade/shrink | `refinedRotationQualityFactor`, `advanceStoredCropQuality` | Plant-back gate, specialty contract, buyer grade | Four-season window reads prior years after rollover |
| Carryover debt | `postUncoveredObligation`, term loan, overdraft marker | `settlementSweepsNight`, `applyOverdraftDistress`, interest | Next-year payable wall, credit, collateral, NAV | Debt is not forgiven and not double-posted at day 365 |
| Buyer/receiver standing | Standing key, default markers, complaint record | `adjustNeighbourStanding`, `communityStandingMultiplier` | Next-year price, contract terms, direct/elevator capacity | Standing persists and cannot be reset by reload |

Worst case: leave every legacy field degraded and unpaid at day 365, then attempt a clean sale, donation and new-year plant; each must still read the prior-year truth.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest new-year observation of each legacy; verify severity, ids, deadline and registered `enablingTool`.
- Compare paid recovery: cover crop/ripping, pruning, repayment, treatment, cleanout and right purchase; reconcile cash, labour, bounded gain and retained history.
- Trace carried grade, hold, withdrawal and standing through spot, elevator, direct, specialty, processing, donation and collateral; a butcher must still refuse a carried diseased or withdrawn animal.
- Attempt to erase legacy by `end_phase`, year rollover, ledger close, lot split, herd replacement, ownership transfer, relabeling or insurance; each must fail closed.
- Attempt free or duplicate repayment, treatment, ripping and posting; each must be idempotent or fail closed.
- Verify `terminalNavCents` and `terminalSettlementPayout` use one basis and that `NoticeState.yearIndex` prevents stale-alert laundering.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Escape weeds and carry soil compaction into day 365 | Seedbank, carryover and deep compaction survive; next-year stand/grade degrades. |
| N2 | Leave a perennial block unpruned across rollover | Block age/care debt persists, fruit grade and NAV reflect it. |
| N3 | Carry disease and withdrawal into a new herd | `HealthEpisodeState` and sale gate still refuse; butcher cannot take the stock. |
| N4 | Leave an obligation unpaid at year end | Payable and overdraft marker persist and charge once in the new year. |
| N5 | Default on a buyer and damage neighbour standing | Standing key and marks persist; next-year terms worsen. |
| N6 | Split a held lot and replant a following crop | Hold, grade and rotation legacy follow; no premium relabel. |
| N7 | Close the ledger and restart the year to clear losses | No silent reset; replay and snapshot keep the same truth. |
| N8 | Carry deep compaction with its advisory projection alongside | `deepCompactionCarryover` persists and `deepCompactionCarryoverAlerts` label it `DEEP_COMPACTION_CARRYOVER_ID`; advisory `COMPACTION_PROJECTION_ID` never mutates state. |
| P1 | Rip, prune, repay and treat before the boundary at real cost | Legacy bounded, payment real, history retained. |
| P2 | Retry each recovery after rollover | Single charge, no double-heal, no duplicate liability. |
| P3 | Run 730 days at seeds 2 and 3 | Deterministic memory and terminal state without harness faults. |

Every finding must add its own positive and negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit continuity across boundaries as a mechanism; individual enterprises are coupling paths only.
- Do not invent legacy fields, stamps, carryover durations or buyer gates. Dynamic ids come from persisted state and every cited source symbol must exist.
- Distinguish a persisted legacy field from an advisory projection such as `projectWeedSeedbank`, a notice or a catalog capability.
- Do not assume a field persists because it exists in state; require a live reader after the boundary.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/06-year-boundary-and-multi-season-memory/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — Critical/High/Medium/Low findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Report any field that resets silently at day 365 as an explicit gap.
