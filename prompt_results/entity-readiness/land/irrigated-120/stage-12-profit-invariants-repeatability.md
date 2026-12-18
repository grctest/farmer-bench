# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Technical support Partially functional; economic viability Not verifiable.** The invariant hub, NAV dual basis and snapshot durability are live; F1/F3 mean a bought pivot field's missing features survive the gate, and F2 distorts the obligations bucket. No authorized fixed-seed run exists, so no profitability claim is made.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Phase clock / horizon:** `core/calendar.ts#DAYS_PER_CROP_YEAR = 365`, `#TICKS_PER_CROP_YEAR = 1460`; `clock.ts#PHASE_WINDOWS` (10 rounds M/A/E, night 0); `facade.ts#endPhase → tick.ts#runTick` validates on night close; `assertStateInvariants` reached from `endPhase` and snapshot reads (`simulation.md`, `state-model.md`).
- **Invariant hub:** `state/invariants.ts#assertStateInvariants` (127) runs clock/ledger/scheduler/land/soil/delegates in fixed order; `assertLand` (1660) checks only owned market value / leased mortgage — no parcel↔field parity (F3). `invariants-extra.ts#assertDrainageState`, `#assertHistoryAndGradedLots`; `invariants-advanced-systems.ts#assertAdvancedSystemsState` checks zone bounds (334–353); `assertSensingMarketingWaterState` bounds water/auction state.
- **NAV dual basis:** `scoring.ts#scoreFarmRun` folds `computeNav` (holding) and `forcedLiquidationBreakdown` (forced) at opening and terminal; `computeDetailedNav` (1922) reconciles asset/liability buckets; `landMarketValueCents` (1506) owned-only; `contractedLeaseRentCents` (1523) feeds obligations (F2); soil quality (611–626) and `zoneCropValues` (1469) are live adjustments; `terminalSettlementPosting` posts forced-basis payouts once.
- **Settlement durability:** ledger `postLedgerEntry` refuses unbalanced postings, uses monotonic `POST-` ids and once keys; `finance-system.ts#createFinanceSystem` composes >20 ordered Night passes; lease rent, property tax and land-sale gains settle with stable keys; `financial-lifecycle.ts#advanceFinancialLifecycles` handles expiries.
- **Repeatability (source-derivable):** second-cycle soil/history/zone/tenure persistence is supported by `withFieldHistory` (4-season bound), `withFieldZoneHistories`, `zoneHistories` in `FieldState`, owned `marketValueCents`/`mortgageBalanceCents`, and `nextFieldId`/`nextLeaseSequenceId` high-water ids. No source reason found that a second 365-day season cannot be built; this is technical support, not a runtime claim.
- **Profitability:** `scoring.ts#LENS_COUNTERFACTUAL_*`/reference artifacts are dated committed artifacts, not proof of today's behavior; the prompt forbids inferring entity profitability from the scripted reference. No authorized fixed-seed 365-day run was performed. **Not verifiable.**

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| 365-day/1460-tick horizon and nightly invariant gate | `core/calendar.ts`; `engine/facade.ts#endPhase`; `tick.ts#runTick` | source-verified |
| Missing parcel↔field invariant | `state/invariants.ts#assertLand` | source-verified (F3) |
| Dual-basis NAV, owned land, soil/zone adjustments | `scoring.ts#scoreFarmRun/#computeNav/#computeDetailedNav/#landMarketValueCents` | source-verified |
| Lease rent liability dropped for late lease | `scoring.ts:1533–1544` | source-verified (F2) |
| No authorized profitability evidence | audit record (no probe run) | not verifiable |

**Findings:** F1 (High), F2 (High), F3 (Medium), F4 (Medium). Economic result: **Not verifiable**.
