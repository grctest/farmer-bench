# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** (economic); technical support **partial** (source-verified).

## Claim under test

Reconcile a fixed-seed 365-day year through diesel purchases at quoted tiers and fees, bulk discounts, elevator premium, fuel burn by machine, heated-trough energy, water maintenance, storm/flood damage and repair, and condition-driven resale. Repeat a second year to prove price, freeze, condition and reserve memory are durable; prove guards fail safely. Confirm the tank, water system and receivables survive the next tick and year boundary.

## Evidence

| Element | Evidence | Class |
|---|---|---|
| Tick/year boundary | `src/farmbench/engine/tick.ts#runTick` (87); diesel lots, scheduled deliveries, structure condition and protection dates persist | source-verified |
| Observation | `buildObservation` (`observe.ts` 3336); reserve and water status readouts | source-verified |
| Ledger once | `postLedgerEntry` (`ledger.ts` 147); prepaid delivery, refuel, ice-breaking, trough heater, repair each post once | source-verified |
| Scoring | `scoreFarmRun` (`scoring.ts` 1320); structures 454-490/826; inventory includes diesel | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts` 121) + storage assignments 748-835 | source-verified |
| Guard paths | reserve, tank capacity, horizon, frozen water, flood, sale-in-use | source-verified |
| Second year | Structural: inventory, scheduled, condition, protection stamps | source-verified |
| Profitability | No run executed (seed `fs-audit-2026`, ruleset `standard`, 365 recorded only) | not verified |

## Economics (source-derived)

- 1,000 L delivered at 5%: gross `1000*(120+15) = 135,000c`, discount 6,750c, net 128,250c, i.e. 128.25c/L; a 500 L order: 67,500c - 1,350c = 66,150c (132.3c/L); a 100 L order: 13,500c (135c/L).
- Elevator pump: `120+20 = 140c/L`, so a yard delivery saves 11.75c/L at 1,000 L.
- Heated trough: `TROUGH_HEATER_COST_CENTS` once per herd; ice-breaking per frozen round.
- **Not established** without a played season.

## Notes

- Technical and economic results are reported separately; no reference or seed-1 profitability is assumed.
