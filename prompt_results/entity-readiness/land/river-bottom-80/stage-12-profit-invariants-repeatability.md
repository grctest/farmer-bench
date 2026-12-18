# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional** for technical support (invariant gap LAND-D; zone-history caveat L-04); **Not verifiable** for economic viability (no authorized fixed-seed probe). Source arithmetic establishes reachability and an impossibility-free horizon, but not profitability or dispatcher success.

## Persona / evidence

Seed `1`, default/standard ruleset, `standard` opening, 365-day horizon (4 phases/day, 1,460 ticks). Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | phase clock (`end_phase`, `end_day`, `reflect`) | clock domain; orders 78/79/80; `reflect` phase `R`; handlers are previews, dispatcher owns transitions | 10 rounds per interactive phase + 10 reflection = 40/day; multi-day sleep clamped to horizon | `tools/registry/clock.ts#clockToolEntries`; `engine/clock.ts#PHASE_WINDOWS`; `runner/dispatcher.ts#clampSleepToHorizon` | source-verified |
| Reachable | one full season | all land tools M/A/E or `*`; rent window days 250–265; notice day 185; installments 1/215 inside horizon | A 365-day path can buy/rent, tile, plant/harvest, pay rent and sell/renew; no source-derived impossibility found | `catalog/data/land-auctions/auctions.json`; `lease-engine.ts:41, 185`; `core/calendar.ts#DAYS_PER_CROP_YEAR=365` | source-verified + committed-artifact |
| Executed | tick / Night composer | `runTick` canonical 16-slot order; `facade.ts#endPhase` nightly invariant scan | Finance Night runs >20 ordered passes; drainage Night runs every Night via scheduler | `engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`; `engine/finance-system.ts`; `engine/scheduler/index.ts:2307` | source-verified |
| Effective | NAV / scoring | `scoreFarmRun` returns holding + forced bases; `computeNav`, `forcedLiquidationNav`, `computeDetailedNav`, `terminalSettlementPayout` | Owned parcel market value, contracted rent liability, soil quality overlay and zoned crops all priced | `engine/scoring.ts`, `engine/state/nav.ts#navFor` | source-verified |
| Settled | once-only posting | ledger keys, `LAND_SALE_TAX_PREFIX` marker, `postCappedLiabilityOnce`, installment application keys | Cash/receivables/inventory/NAV post once per cycle | `engine/ledger.ts`, `engine/tax.ts`, `engine/finance/obligations-night.ts` | source-verified |
| Invariant | `assertStateInvariants` | Single fail-fast gate on night close and snapshot reads | Covers unique ids, ledger balance, soil bounds, drainage bounds (`assertDrainageState`), harvest summaries, advanced systems; **does not** assert parcel↔field feature parity | `engine/state/invariants.ts#assertStateInvariants`, `#assertLand` (1659–1673); `state/invariants-extra.ts` | source-verified — **LAND-D** |
| Repeatable | second season | `FieldState` persists `soil`, `fieldHistory`, `zoneHistories`, `zones`, `drainage`; tenure in `land.parcels` | Soil/history/zone/tenure survive the year boundary; zone-history mirror caveat L-04 remains | `engine/state/field-state.ts`; `engine/crop-zone-commit.ts`; `engine/clock.ts#advancePhase` | source-verified |
| Recoverable | guard paths | `ALREADY_HELD`, `INSUFFICIENT_FUNDS`, `AUCTION_*`, `SALE_REQUIRES_LIEN_RELEASE`, `PRECONDITION_FAILED`, `VALIDATION_ERROR` all return input state | Non-destructive; enabling tools named; no known harness-crash path in the river-bottom loop | `leases.ts`, `land-auctions.ts`, `tool-domains.md#Result codes` | source-verified |
| Economic | profitability | Not evidenced by source or committed artifacts for this parcel | Catalog provenance `estimate/low`; no authorized fixed-seed run; scripted reference is not evidence for this entity | `catalog/data/parcels.json`; prompt scope guard | not verifiable |

## Reconciliation (source-derived arithmetic, not a runtime claim)

- Purchase: 520,000¢/ac × 80 ac = **41,600,000¢**; 2% closing = **832,000¢**; total **42,432,000¢**. Financed at 80% LTV requires ≥ **8,486,400¢** down (`parcelMinimumDownPaymentCents`).
- Rent auction: engine reserve ≈ 520,000 × 0.032 × 1.07 × cycle = **~17,804 × cycle ¢/acre** (cycle ∈ [0.6, 1.4]), window days 250–265, inside the horizon. Catalog rent 28,000¢/ac is disclosed but the engine reserve is the gate.
- Tile: 95,000¢/ac × 80 = **7,600,000¢** install; blowout repair = 8% = **608,000¢**.
- All cited days (1, 215, 185, 250–265, 365) fall within one crop year; no source arithmetic impossibility found. These figures establish reachability, **not** profitability.

## Findings for this stage

- **LAND-D (Medium)** — the invariant hub does not verify parcel↔field parity, so RB-01 corruption survives every tick and year boundary. See `findings-and-fixes.md`.
- **L-04 (Low)** — zone-history mirroring asymmetry; needs runtime confirmation (not re-probed).
- **Economic verdict: Not verifiable** — no authorized fixed-seed probe; the technical-support verdict is reported separately and does not assert profitability.

## Repeatability note

A second season can start from the persisted post-sale/post-renewal state: soil, field history, zone history and tenure persist in `FieldState`/`land.parcels`, and `assertStateInvariants` (with the LAND-D gap) is the gate. Source shows the mechanics; the actual two-season run was not executed.
