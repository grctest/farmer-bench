# Gate 6 — Settled and durable (failure modes & invariants)

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities. **Stakeholder stage 7** (Failure modes and recovery) is also covered here.

## Evidence matrix

| Check | Evidence (current source) | Class |
|---|---|---|
| Ledger posts once, cash derived from ledger | `tools/registry/community.ts#applyCashLedger` (~188–212) calls `ledger.ts#postLedgerEntry` and recomputes `finance.cashCents = accountBalanceCents(ledger, 'cash')`; `trade_with_neighbour`/`respond_to_complaint`/`donate` all use it | source-verified |
| Deterministic replay keys | `deriveDonationTransferId` (`community.ts#265–270`) = `donation-<year>-<day>-<neighbour>-<sourceId>`; `complaintRecordId` + `findComplaintRecord` replay guard (registry ~1648–1659); `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` dedup (`crop-interventions.ts#412–413`) | source-verified |
| Standing/reputation persisted in state, not recomputed | `reputation.ts#adjustReputation` (~240–249) returns a new state with the updated record; `community.ts#adjustNeighbourStanding` (~550–573) maps `state.neighbours[]`; `scenario.ts#buildStartingState` seeds both | source-verified |
| Invariants validate community/reputation each tick | `state/invariants.ts#assertStateInvariants` (~191–195) calls `assertCommunity`, `assertCommunityEquipmentLoans`, `assertFoodBankIntake`, `assertReputation`, `assertStandingReloadRoundTrip`; `tick.ts#runTick` (~116–118) invokes it every tick unless `validate:false` | source-verified |
| Community/reputation bounds | `invariants-community.ts#assertCommunity` (~47–49) requires neighbour standing to be a safe integer 0..100; `#assertReputation` (~200–232) requires score 0..100, non-negative defaults/violations, valid clock fields, string reason; `#assertFoodBankIntake` and `#assertCommunityEquipmentLoans` bound the optional seams | source-verified |
| NAV prices orchard standing once with donation neutralization | `scoring.ts#environmentalQualityBreakdown` (~629–653): `(pricedStanding - 50) × 400` cents per neighbour, where `pricedStanding = standing - min(donatedPoints, standing)`; both NAV bases consume the same breakdown (`computeNav` ~762, `scoreFarmRun` ~1291) | source-verified (committed-artifact constants: `NEUTRAL_STANDING_POINTS=50`, `STANDING_CENTS_PER_POINT=400` at ~412–414) |
| Lease lessor standing priced from named key | `scoring.ts#657–660` uses `getReputationScore(state, landlordReputationKey(state))`; `landlordReputationKey` resolves the active agreement's `landlordId` (`reputation.ts#161–177`). Lessor is `landlord-hansen`, not orchard | source-verified |
| Night settlement runs | `finance-system.ts#createFinanceSystem` (~159) calls `communityComplaintsNight` first; `tick.ts#runTick` runs all systems in hard-coded order and validates after | source-verified |
| Failure modes specific and non-destructive | Missing key → `UNKNOWN_NEIGHBOUR`/`UNKNOWN_LOAN`; out-of-range magnitude → clamped and echoed in `ignoredArgs` (`file_complaint` ~1639–1642); low-standing sale → no refusal but worse multiplier (`trade_with_neighbour`, see NOR-A1/NO-L nuance); missed notice → `LEASE_NOTICE_GIVEN`/lease engine notices; caller-forged band → ignored because price reads `neighbour.standing`. Only lend/return fails safely (**NO-M1**) | source-verified |

## Complete trace

- **Public tool/action and schema:** all community mutations plus `get_observation`; no new schema surface at settlement.
- **Registration/availability predicate:** community entries and night systems as cited; `assertStateInvariants` is unconditional per tick by default.
- **Handler:** `applyCashLedger` for cash; `mirrorNeighbourStanding` for standing/reputation; night wrappers for causal complaints.
- **Engine mutation:** cash/inventory/reputation/standing changes are returned as replacement state and committed by the dispatcher only after validation/idempotency (`tools.md#Dispatcher sessions`, `dispatcher.ts#invokeTool`).
- **Scheduler/Night caller:** `tick.ts#runTick` → `finance-system.ts#createFinanceSystem` → `communityComplaintsNight`; scheduler binds work orders and validates at `scheduler/index.ts#1578`.
- **Persisted state and invariants:** `state.ledger`, `state.finance.cashCents`, `state.inventory`, `state.neighbours`, `state.reputation`, `state.notices`, `state.extendedSystems`; assertions as tabled.
- **Observation/alert:** postings and notices surfaced in `buildObservation`; complaint chain projected by `communityObservationBlock`.
- **Ledger/NAV settlement:** `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`/`scoreFarmRun`/`environmentalQualityBreakdown`; forced-liquidation posting only at terminal (`season/attempt.ts#terminalSettlementPosting`, per `lat.md/scoring.md`).
- **Exact source symbols:** as cited; **source-verified**.

## Assessment

**Pass.** Cash/inventory/standing/reputation post once through deterministic keys, survive every tick under the invariant hub, are priced once into both NAV bases, and Night complaint settlement actually runs. Rejection codes for missing keys, out-of-range magnitudes, insufficient funds/inventory, replayed notices and caller-forged price/grade labels are specific and non-destructive. The only failure-mode hole is the lend/return guard (`NO-M1`), which is tracked in gate 3; it corrupts cash/standing at tool time but does not crash the invariant sweep. Runtime not re-probed.
