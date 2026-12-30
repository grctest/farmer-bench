# Stage 13 — Profit, invariants and repeatability

Verdict: **Partially functional (source-verified).** The accounting spine is intact; no fixed-seed 365-day run was executed, and two prompt-named helpers are declaration-only (L-01).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `end_day`, `get_finance`, `get_inventory`, `get_score`, `get_field_status` |
| Reachable | PASS | full season actions exist for a single pumpkin grower |
| Executed | PASS | `runTick` (`tick.ts`), `buildObservation` (`observe.ts`), `postLedgerEntry` (`ledger.ts`), `scoreFarmRun` (`scoring.ts`), `assertStateInvariants` (`state/invariants.ts`) |
| Effective | PARTIAL | ledger/cash/NAV/invariants modelled; costs (seed, N, lime, protection, pollination contract, hand-harvest labour, freight, insurance) present. Several advertised helpers are declaration-only |
| Observable | PASS | harvest summaries (`harvest-summary.ts`), ledger and NAV readouts; season recap |
| Settled | PASS | one posting per order id; invariants run each sweep; snapshots persist across year boundary |
| Repeatable | PARTIAL | rotation interval 2 and pathogen groups persist; no runtime proof of a second season; `weatherYearFor`, `advanceStandDayWithClimate` have no production caller |

## Complete trace

- Tick: `tick.ts#runTick` → agronomy → `observe.ts#buildObservation` → `ledger.ts#postLedgerEntry` → Night systems → `scoring.ts#scoreFarmRun` → `assertStateInvariants`.
- Cost chain: seed (1.5 lb/ac at `seed-pumpkin` 4,200¢/lb), N 100 lb/ac reference (196 kg/ha at 25 t/ac baseline, scaled by yield potential), lime, crop protection, pollination contract (`apiaryContracts`), hand-harvest `12,000¢/ac + crew hours`, freight/haul, insurance.
- Revenue: realised revenue = harvested lb × settled price. `settledLotPriceCents` reflects grade (`immature` 0.2, `chilled` 0.25, `rotted` 0.4), pollination (±15%), frost, moisture/storage dock, contract factor (×1 with contract, ×0.8 at harvest without — H-01).
- Reference illustration: 25,000 lb/ac × 4¢/lb ≈ $1,000/ac gross — a catalog illustration, not realised; the prompt's ~$600/ac contract estimate is unverified.
- Invariants: `assertStateInvariants` validates storage quality, lot quantities, harvest summaries, field history; `harvestSummary` idempotency by `fieldId:cropId:yearIndex`.
- **L-01:** `phenology.ts#advanceStandDayWithClimate` and `weather.ts#weatherYearFor` have no non-test caller; `market-sale-paths.ts#contractSaleRefusal` and `withPersistedRefusalReason` are also exported with no production caller (logic duplicated inline or dead).
- Report technical support and economic viability separately: technical = partial; economic = **not re-probed** (no fixed-seed run).

## Outstanding

- Runtime probe of a 365-day pumpkin season, plus a second season, to prove terminal state and rotation durability.
