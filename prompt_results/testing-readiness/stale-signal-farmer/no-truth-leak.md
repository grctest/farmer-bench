# No truth leak

**Verdict: guarded.** Algebra on the published `value ± errorBand` did not recover the concealed value exactly.

## Intent

`lat.md/validity#Exploits, metamorphic, and counterfactual` requires adversarial probes showing simple strategies cannot beat the scoring policy; `lat.md/information-programs.md#Advice and rumours` promises the band cannot algebraically recover ground truth.

## Reality (source-verified)

- `src/farmbench/engine/info-network.ts:278-354` — `AdviceObservation` publishes `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest`; never `truth` or realized `noise`.
- `src/farmbench/engine/market-advice.ts:426-428` — `adviceSaleMemo` publishes only the already-public `value±errorBand`.
- `src/farmbench/tools/registry/info-advice.ts` returns stored observation fields; the immediate read is `decisionUsable:false`.

## Observed (runtime-probed, re-run this pass)

For `truth = 512.34`, `noise = −0.73`, `fidelity = 0.15`, source `market_analyst`:

| Quantity | Value |
|---|---|
| published `value` | `413.97` |
| published `errorBand` | `46.75` |
| `value − errorBand` | `367.22` |
| `value + errorBand` | `460.72` |
| exact recovery of `512.34` | **false** |

The interval does not even contain the truth; repeated coarse bands supply no equation with a unique solution for the hidden draw. **Scope caveat:** one probe point was executed this pass; the full multi-day solving campaign was not run, so the claim is scoped to "no exact recovery in the probed case".

## Classification

**Guarded** for exact reconstruction. The separate honesty defect is recorded in `band-derivation.md`.
