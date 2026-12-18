# Stage 10 — Profit, invariants and repeatability

**Verdict: Not verifiable.** The full-year reconciliation and second-year persistence check require a fixed-seed dispatcher run, which was not performed. Source-derived arithmetic does establish two economic defects (EQ-C1, BLF-USED-NAV); it cannot establish entity profitability or runtime success.

**Persona:** seed `3`, `standard`, 365 days (1,460 ticks); described second-year check. **Runtime:** not re-probed.

## Evidence matrix

| Gate | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Invariants | dispatcher post-invoke `assertStateInvariants` | n/a | rejects state that violates machine ids, resale bounds, work-order refs, lay-up refs | Night tick checks via `facade#endPhase` | spreads survive tick/phase/year | n/a | n/a | `runner/dispatcher.ts#invokeToolCore` (1620), `state/invariants.ts` (799, 1363, 1568) | source-verified | Pass |
| Year boundary | `advancePhase` rolls day 365 → next `yearIndex` | clock tools | lay-up/lease expiry stamped by year | `clock.ts#advancePhase`, `machinery-system.ts#repossessExpiredLeases` | `layUpThroughYearIndex`, `leaseExpiry*` | status `leaseRemainingDays`, notices | n/a | `simulation.md#Absolute day`, `machinery-system.ts` (1618) | source-verified | Pass (static) |
| Profit reconciliation | n/a | n/a | source arithmetic only: used mint ≈ 39,150¢ vs 90,000¢; flat +10 condition/order | n/a | n/a | n/a | cash/NAV postings exist | `findings-and-fixes.md` EQ-C1 / BLF-USED-NAV | source-verified | Defects proven; profit not |
| Repeatability / second year | n/a | n/a | hours/condition are persisted fields (`engineHours`, `condition`) recomputed by `withRecomputedResale` | Night odometer/wear on every phase | `engineHours`, `odometerKm` persist | second-year run not executed | n/a | `machinery.ts#withRecomputedResale`, `machinery-system.ts#applyMachineOdometer` (671) | source-verified | Not verifiable |

## Reconciliation (source-derived, not runtime)

- **Acquisition.** New blade: −180,000¢ cash, +180,000¢ machine NAV at mint. Used blade: −90,000¢ cash, +≈39,150¢ NAV at mint (BLF-USED-NAV). Lease: −4,800¢ now + 11 scheduled payments, no equity.
- **Configuration.** 0.5 h switch and 4 km travel charged to a bound order (or reported `plannedOnly`); operator pay accrues when an operator is bound.
- **Operation.** 5 L/h from a 70 L tank for the power unit, fuel priced by `dieselQuoteCentsPerL` + delivery/bulk tiers; wear lowers condition and recomputes resale; a construct completion adds a flat 10 condition points and 10% of the structure's full resale basis to NAV (EQ-C1).
- **Service/repair/lay-up.** 100 h / 500 km service clocks; repair quote from `repairQuoteCents`; 8,500¢ lay-up; each posts once.
- **Resale.** `sell_machine` nets 3% commission + 15,000¢ transport; for a low-value blade the flat transport is a large fraction of the quote, another reason the used path is unattractive.
- **Construction value.** Per order the priced NAV benefit is `10% × structure fullResaleValueCents`, independent of hours/fuel/load — the core reason EQ-C1 is Critical.

## Repeatability

- Hours, condition, odometer, lay-up and lease stamps are persisted and recomputed through single-writer helpers (`withRecomputedResale`, `repairMachine`, `applyMachineOdometer`), so a second season has the seams needed to preserve state. **Whether an actual second-year dispatcher run preserves them without a harness fault is not verified** and would require the skipped probe.

**Finding(s):** EQ-C1 (Critical), BLF-USED-NAV (Medium); no runtime profitability claim. Back to the [pack index](README.md).
