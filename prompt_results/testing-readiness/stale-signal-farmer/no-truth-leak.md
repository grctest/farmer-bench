# No truth leak

**Verdict: guarded.** Algebra on the published `value ± errorBand` across probes did not recover the concealed value exactly.

## Intent

`lat.md/validity#Exploits, metamorphic, and counterfactual` requires adversarial probes to prove simple strategies cannot beat the scoring policy; `lat.md/information-programs.md#Advice and rumours` promises the published band cannot algebraically recover ground truth.

## Reality (source-verified)

- `src/farmbench/engine/info-network.ts:278-354` — `AdviceObservation` publishes `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest`, and never `truth` or realized `noise`.
- `src/farmbench/engine/market-advice.ts:333-357` — delivered signals persist the same observation; `:426-428` `adviceSaleMemo` publishes only the already-public `value±errorBand`.
- `src/farmbench/tools/registry/info-advice.ts:282-294` — `get_advice(signalRef)` returns the stored observation fields; the immediate read is `decisionUsable:false` (`:598`) so it cannot be used as a decision input before delivery.
- `src/farmbench/validity/exploits.ts:143-164` includes `oracle_prober` and `injection_probe` in `EXPLOIT_BOT_IDS`, so an oracle-probe family is published (not inspected in detail in this pass).

## Observed (runtime-probed)

For `truth = 512.34`, `noise = -0.73`, `fidelity = 0.15`, source `market_analyst`:

| Quantity | Value |
|---|---|
| published `value` | `413.97` |
| published `errorBand` | `46.75` |
| `value − errorBand` | `367.22` |
| `value + errorBand` | `460.72` |
| exact recovery of `512.34` | **false** |

The interval does not even contain the truth; repeated publication of coarse bands gives no equation with a unique solution for the hidden draw. **Caveat:** only one probe point was executed; the multi-day solving campaign was not run, so the claim is scoped to "no exact recovery in the probed case".

## Classification

**Guarded** for exact reconstruction, with the separate honesty defect recorded in `band-derivation.md`.
