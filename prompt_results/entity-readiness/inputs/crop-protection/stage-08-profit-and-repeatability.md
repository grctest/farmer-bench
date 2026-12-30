# Stage 8 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for crop protection SKUs through purchase and application cost against the yield/quality gained, repeat a second season to prove state persistence and `assertStateInvariants` holds, and report technical support and economics separately.

## Verdict

**Partially functional.** The technical loop is source-traceable end to end, settles exactly once, persists across the tick/phase/year boundary and is covered by the invariant hub. **Economics are not evidenced**: no fixed-seed 365-day run was executed, and the catalog prices/label magnitudes are provisional (`estimate`/`low`).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Executed | Tick advances the scheduler, which completes the spray and calls the settlement seam | `src/farmbench/engine/tick.ts#runTick` (line 83); `scheduler/index.ts` → `applyCropWorkOrderCompletion` | source-verified | Pass |
| Settled | Ledger posts once: cash debit at order, prepaid→inventory at delivery, inventory→`crop_protection` at completion | `postLedgerEntry` (`ledger.ts:150`); `placeInputOrder`; `deliverDueInputOrders`; `applySprayWorkOrderCore` | source-verified | Pass |
| Settled | NAV includes the remaining inventory basis and cash; the expense flows through the P&L | `scoring.ts#collectRawSums` (`state.inventory.reduce(lot.valueCents)`); `scoreFarmRun` (`:1408`) | source-verified | Pass |
| Settled | `crop_protection` is a first-class expense account | `ledger.ts:94` chart of accounts | source-verified | Pass |
| Invariants | Full hub runs after every tick by default | `runTick` (`options.validate ?? true`) → `assertStateInvariants` (`invariants.ts:256`) | source-verified | Pass |
| Invariants | Field chemical bounds (`weedSeedbank`, `herbicideCarryover`, resistance) checked | `assertFieldChemicalState` (`invariants.ts:750`) | source-verified | Pass |
| Invariants | Ledger cash equals `finance.cashCents`; inventory/reservation bounded | invariant hub cross-cutting checks; `fertilizer` reservation check not applicable to spray | source-verified | Pass |
| Repeatability | Annual spray totals reset at year boundary | `sprayRateYearIndex` read by `annualAppliedForField`; `priorYearSpraysByMode` | source-verified | Pass |
| Repeatability | Resistance and carryover persist across seasons | `fieldMoaResistance` scans prior-year work orders; `herbicideCarryover` decays in agronomy | source-verified | Pass |
| Repeatability | A second fixed-seed year would start from the same seeded draws | deterministic seeds, `input-market` draw keys include yearIndex | source-verified | Pass (mechanism) |
| Economics | Cost is catalog-derived and posted | `placeInputOrder`; `applySprayWorkOrderCore` | source-verified | Pass (mechanism) |
| Economics | Positive net return is demonstrated | no runtime run executed | — | **Not evidenced** |

## Source-derived arithmetic (not a runtime measurement)

Per full-label-rate acre (catalog `base_price.amount_cents` × `maxRateLPerAcre`):

| SKU | $/L | max L/ac | cost/ac |
|---|---|---|---|
| `herbicide-broadleaf` | 18.50 | 2.5 | $46.25 |
| `herbicide-grass` | 22.00 | 1.5 | $33.00 |
| `insecticide-generic` | 34.00 | 0.75 | $25.50 |
| `fungicide-generic` | 41.00 | 1.0 | $41.00 |
| `fungicide-blight` | 48.00 | 1.2 | $57.60 |

On the shipped corn ceiling (220 bu/ac × $4.60/bu = $1,012/ac), the maximum weed seedbank yield penalty (`soilMemoryYieldFactor`, −15% at seedbank 1.0) is ~$151.80/ac, and the default starting seedbank (0.15) yields only ~2.25% (~$22.80/ac). A full-rate `herbicide-broadleaf` pass at $46.25/ac therefore does not pay back at the default seedbank; it pays only as seedbank rises or pest/disease quality loss (pest quality ~0.55 without spray vs 1.0 within 21 days) becomes material. This is a source-derived implication, not an observed season result.

## Trace

- **Purchase cost.** `order_input` posts `prepaid_expenses`/`cash`; delivery posts `inventory`/`prepaid_expenses`; the completion posts `crop_protection`/`inventory` (plus a payable for any over-application shortfall and the standing multiplier cash leg). All entries are keyed to the order id.
- **Gain.** The harvested crop's quality includes `pestQuality` (geometric blend over sensitivities) and yield includes weed seedbank/carryover and `sprayDamage`; the harvest settlement and `scoreFarmRun` consume the persisted state.
- **Durability.** `runTick` calls `assertStateInvariants` each tick (full hub by default) and `assertSummaryInvariants` always; field chemical bounds and ledger-cash parity are invariant checks.
- **Repeat.** Year-indexed fields (`sprayRateYearIndex`, `plantBackUntilYear`, `rei.untilYearIndex`) reset per crop year while resistance is rebuilt from completed work orders across years, so a second season starts from a clean annual cap with carried chemistry memory.

## Findings touching this stage

- Economics: not evidenced (no fixed-seed run).
- Technical: F-CP1..F-CP6 (see [findings-and-fixes.md](findings-and-fixes.md)).
