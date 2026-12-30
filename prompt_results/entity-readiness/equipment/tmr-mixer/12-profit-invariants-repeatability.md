# 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year through purchase/lease, diesel, maintenance, repairs, lay-up and lost milk to ending NAV; repeat a second year; drive the guard paths; confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report technical support and economic viability separately.

## Evidence matrix

| Gate | Symbol / path | Behaviour | Evidence |
|---|---|---|---|
| Tick loop | `runTick` (`engine/tick.ts:83`) → `createMachinerySystem` (`engine/machinery-system.ts:266`) | Night maintenance, lay-up, cold exposure, lease repossessions, spill/leak, fire; all phases wear/odometer for worked orders | source-verified |
| Post-invoke invariants | `assertStateInvariants` in `runner/dispatcher.ts:1660` | Every successful tool replacement is validated before commit | source-verified |
| Machine invariants | `invariants-foundation.ts:329-337` | `fuelTankL` and `fuelCapacityL` finite non-negative; `fuelTankL ≤ fuelCapacityL + 1e-9` when capacity exists | source-verified |
| Ledger | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `assertLedgerBalanced` | Double-entry postings balance; once-keys on repair and failed-sale fee | source-verified |
| NAV | `scoreFarmRun` (`scoring.ts:1408`) → `computeNav` (`scoring.ts:862`) | Holding and forced NAV include `machine.resaleValueCents`; leased = 0 | source-verified |
| Repeatability | machine fields persist | condition, engine hours, last service, calibration stamps, fuel tank, laid-up years, repair/downtime all survive snapshot round-trip | source-verified |
| Guard paths | `mix_tmr` early returns | No mutation on any rejection; see stage 11 | source-verified |

## Source-derived economics (not a proof)

- Feed value is conserved: `mix_tmr` copies the four lots' proportional `valueCents` into the `tmr-ration` lot; `feed` moves it into `feedReserveValueCents`. No recipe margin is created.
- Fuel cost per full 7,500 kg batch: 3.75 h × 5 L/h = 18.75 L, priced at (diesel base + 15 c/L) with no bulk tier at that size. At the 120 c/L fallback this is ~2,531 c.
- Wear per full batch: 3.75 × 0.5 × 0.1 = 0.1875 condition points (mild) — at a 3.5 M c full-condition basis and the 0.25 haircut this is ~4,900 c of book value; cold-season wearFactor 4 makes it ~8× that.
- Milk effect: a 7-day TMR top-dress multiplies daily milk by 1.1; for a 40-cow herd at ~30 kg/day this is ~120 kg/day × 7 = ~840 kg extra.
- **Caution:** these are source-derived unit economics, not a fixed-seed run. No seed/ledger replay was executed, so profitability is unproven. In particular, the fuel dead-end caps the number of batches before a replacement wagon is needed.

## Technical support vs economic viability

- **Technical support: Partially supported.** The entity's core tools, engine mutations, Night hooks, observations, ledger and NAV paths exist and are coherent. Blocking gaps: refuel dead-end (TMR-F01); caller-supplied conditions (TMR-F02); no live breakdown/work-rate on the mix path (TMR-F05); cold-start failure absent (TMR-F04).
- **Economic viability: Not verified.** A fixed-seed 365-day run was not performed (requires explicit operator authorization). A generic or reference dairy margin does not prove this wagon profitable.

## Gate verdicts

- **Invariants:** pass — hub runs on every committed call and remains satisfied by the mix path (the tank has no capacity to overflow).
- **Snapshots / year boundary:** pass — all relevant stamps are persisted.
- **Guard paths:** pass — refusal paths are non-destructive.
- **Repeatability:** **blocked** in a practical 365-day run by the fuel dead-end.
- **Terminal state:** not exercised.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **partially functional**.
