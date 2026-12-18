# Stage 7 - Service quality and gates

**Result: Partially functional.** The accuracy/bias draw is applied and a poor
roll degrades the read, but the applied sale cap is source-blind (MA-108),
accuracy never decides direction (MA-106), basis/HTA guidance reaches its rails
while options, supply-shock and yield guidance reach nothing (MA-104), and the
source/topic cross-product sells full-price reads whose output cannot be used
(MA-109).

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 7.1 | The accuracy/bias pair is applied: `adviceObservation` shifts by bias and scales noise by `1 - accuracy`; `adviceQualityMultiplier` folds `accuracy - bias` and conflict into fidelity. | source-verified | `src/farmbench/engine/info-network.ts` lines 429-498 | Pass |
| 7.2 | A poor roll degrades the value: for fixed truth a larger absolute noise moves the value away from truth, and lower fidelity narrows the noise range rather than improving the draw. | source-verified | `src/farmbench/engine/info-network.ts` lines 442-446, 449-458 | Pass |
| 7.3 | The applied `sell_spot` multiplier is source-blind: the 100 bps cap is one global constant and the free `neighbour_coffee` source reaches the same clamp. | source-verified | `src/farmbench/engine/market-advice.ts` lines 65, 546-554; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 701-704 | Fail (MA-108, Medium) |
| 7.4 | Accuracy does not determine the sign: bias 0.10 puts the value above the current price most of the time, so the +1% cap is reached ~69.6% of draws and the -1% floor ~26.1% under the fixed assumptions. | source-verified (source-derived arithmetic) | stage 2 row 2.11; `src/farmbench/engine/info-network.ts` lines 442-446; `src/farmbench/engine/market-advice.ts` lines 533-555 | Material (MA-106) |
| 7.5 | A high-accuracy, low-bias source (vet 0.90/0.04) reaches the +1% cap slightly less often (~65.2% vs ~69.6%) and earns a similar expected multiplier (~+0.405% vs ~+0.435%) at half the fee (25,000c vs 50,000c), because bias dominates the clamp. | source-verified (source-derived arithmetic) | quality 0.86 vs 0.50; noise ranges +/-0.989 vs +/-0.575; `adviceSalePriceMultiplier` | Fail (MA-108/MA-106) |
| 7.6 | Price-spike advice feeds a real decision only through the current price in the multiplier; the signal itself is a pre-spike snapshot. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 524-538; `src/farmbench/engine/market-advice.ts` lines 521-555 | Partial (MA-105) |
| 7.7 | Supply-shock advice feeds no marketing decision: no consumer reads the delivered `supply_shock` signal. | source-verified | `src/farmbench/engine/market-advice.ts` lines 283-292; grep shows no `signalRef` in input-market tools | Fail (MA-104, High) |
| 7.8 | Basis and HTA guidance change their documented sale paths: basis locks the contract basis, HTA locks the delivery reference. | source-verified | `src/farmbench/engine/marketing-contracts.ts` lines 726-829; `src/farmbench/tools/registry/markets.ts` lines 523-586, 687-693; committed test `tests/market-advice-settlement.test.ts` lines 228-276 | Pass |
| 7.9 | Options guidance changes no sale path: `open_option`/`settle_option` have no `signalRef` and no floor from a delivered signal. | source-verified | `src/farmbench/engine/market-advice.ts` lines 271-282, 521-525; options tools in `src/farmbench/tools/registry/advanced-systems.ts` | Fail (MA-104, High) |
| 7.10 | The error band is derived from published parameters and the rounded value, never from the realized noise draw, so `value +/- band` cannot algebraically recover hidden truth. | source-verified | `src/farmbench/engine/info-network.ts` lines 447-458; `lat.md/scheduler.md` "Economy, information and capacity" | Pass |
| 7.11 | `get_advice` does not gate topic by source kind, so the analyst is charged 50,000c for weather, equipment and yield reads whose decision output belongs to other sources or to nothing. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 345-361, 513-538, 666-680; `src/farmbench/engine/equipment-advice.ts` lines 34-41 | Fail (MA-109, Medium) |

## Full trace

1. **Public surface.** `get_advice {source, topic, crop_id}`; later
   `sell_spot`/`sign_marketing_contract`/`price_hta` with `signalRef`.
2. **Registration/availability.** All topics are accepted for all sources; the
   handler does not gate topic by source kind.
3. **Handler.** `fidelityMultiplier = sensor x subscription x quality x
   knowledge-flag reduction`, floored at 0.15; `noise = uniform x fidelity x
   (1 + lag x 0.15)`; `observation = adviceObservation(source, truth, noise,
   fidelity)` (`src/farmbench/tools/registry/info-advice.ts` lines 545-603).
4. **Engine mutation.** The pending request stores `noise` and `fidelity`, so
   quality is fixed at request time.
5. **Scheduler/Night caller.** `advanceAdviceNight` materializes the signal.
6. **Persisted state and invariants.** The signal is bounded and partly
   validated (see stage 13).
7. **Observation/alert.** The result publishes `observationFidelity`,
   `marketSensorMultiplier`, `errorBandBeforeSensor`/`errorBandAfterSensor`,
   accuracy and bias.
8. **Ledger/NAV settlement.** The fee is paid regardless of the quality of the
   roll.
9. **Repeat.** Each read is independent except for the shared per-source/day/phase
   noise coordinate (the same source/day/phase draws the same uniform).

## Findings in this stage

- **MA-104 (High)** - options, supply_shock, yield and buyer_reputation have no
  consumer.
- **MA-106 (Medium)** - accuracy does not decide direction.
- **MA-108 (Medium)** - source-blind cap.
- **MA-109 (Medium)** - full-price reads for outputs that cannot be used.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Partial (price/basis/HTA yes; others no) |
| Observable and recoverable | Pass for terms and expiry |
| Settled and durable | Pass for the fee |
| Repeatable and economical | Partial |

## Stage verdict

Partially functional. Quality is applied and disclosed, but the source-blind cap
plus the bias-driven sign mean the 0.60/0.10 pair does not produce the decision
quality the label implies, and four topics never reach a gate.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
