# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable**

No fixed-seed dispatcher probe was executed (operator instruction), so a 365-day reconciliation, a second-year persistence run and guard-path driving cannot be claimed. Persistence, invariants and settlement are source-wired; economic viability is unestablished.

## What is source-wired (not runtime-probed)

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Tick / four-phase clock | `runTick` drives systems; `createMachinerySystem` is registered unconditionally in `systems.ts` and runs wear, odometer (every phase), Night service/lay-up/cold-exposure/lease-repossession. | source-verified — `engine/tick.ts#runTick`, `engine/systems.ts` lines 189–197, `machinery-system.ts#createMachinerySystem` lines 258–689. |
| Post-invoke invariants | `assertStateInvariants(nextState)` runs on every mutating invoke and rejects on violation; ledger postings are balanced and once-keyed. | source-verified — `runner/dispatcher.ts` line 1620; `engine/ledger.ts#postLedgerEntry`. |
| Ledger / cash mirror | `finance.cashCents` is recomputed from the ledger (`accountBalanceCents`) after purchases, sales, repairs, lay-up, refuel and TMR fuel/wear postings. | source-verified — `engine/ledger.ts#accountBalanceCents`; handlers across machinery registries. |
| Scoring / NAV | `scoreFarmRun` includes machinery at resale, receivables at par, and holding vs forced-liquidation marks. | source-verified — `engine/scoring.ts#scoreFarmRun`. |
| Persistence across year | Lay-up uses `layUpThroughYearIndex = year+1`; lease expiry uses `dayOrdinal`; calibration/composition/resale stamps are persisted fields and consumed on reads. | source-verified — `machinery-system.ts`, `machinery.ts`, `inputs.ts`. |
| Second-year seams | Wear, condition, service history, odometer, calibration days, ration-lot composition and resale basis are all persisted on the machine/lot state, so a second season reads them. | source-verified — same symbols. |
| Guard paths | Missing component, frozen pad, grounded/broken wagon and empty tank all have source-verified rejection codes (Stage 11). | source-verified — Stage 11 matrix. |

## Economic reconciliation (source-derived, not executed)

- Capital: new 3,500,000¢ / used 1,800,000¢ / lease 78,000¢ per month (12 scheduled payments). (committed-artifact)
- Per mix: 5 L/h × `mixingHours` diesel at the shock/macro-aware quote + ~15¢/L delivered fee; wear ~100¢ per condition point; calibration debit up to 10% of ration output when overdue. (source-verified)
- Milk effect: a successful mix stamps a 1.1× milk multiplier for 7 days; a missing line or overdue setting cuts yield and health. `dailyMilkKg` is the Wood-curve authority. (source-verified)
- Ending NAV: sum of machine `resaleValueCents` (used units mint at ~761,250¢ — TMR-USED-NAV) plus cash/receivables. (source-verified arithmetic)

No seed was run, so neither a profit figure, a break-even nor a "terminal state without harness faults" claim is made. A reference dairy margin from a different lens does not prove this wagon profitable (the prompt explicitly forbids that inference).

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Invariants run post-invoke and ledger posts once/balanced | source-verified | Pass |
| State persists across tick/phase/year for the wagon's seams | source-verified | Pass |
| Fixed-seed 365-day profit and second-year repeatability | runtime-probed | **Not verifiable** — no probe |

## Stage findings

- None new. Open findings that block a clean repeatable loop are carried from other stages: TMR-TANK-FUEL (High), TMR-USED-NAV (Medium), TMR-TANK-CATALOG (Medium), TMR-PAD-CONDITIONS (Medium), TMR-SHORT-COMPONENT-HINT (Low).

Back to [README index](README.md).
