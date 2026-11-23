# Stage 5 — Error reconstruction

## Question

Can a published absolute error plus a known realized value solve for the hidden truth, making the withholding cosmetic?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` (line 11) promises paid advice cannot reveal ground truth for free. The audit lens sharpens this: a published absolute error must not let an agent reconstruct the concealed value.

## The algebra

`adviceObservation` (`info-network.ts:302-316`) computes:

```
spread  = 1 - accuracy                      (accuracy published)
value   = round100(truth*(1+bias) + noise*spread*|scale|)   (value published)
error   = round100(|value - truth|)         (error published)
```

Given only the published `value` and `error`, the hidden truth lies in the two-element set `{value - error, value + error}`. The tool also publishes `accuracy`, `bias`, `observationFidelity`, and `lagDays`, so the noise bound `|noise| <= fidelity*(1+lag*0.15)` is public too; an agent can test which candidate is consistent with the reported value, or intersect the two-element sets across several sources on the same topic. No canonical-state access is needed.

## Observed result (fixed-seed --seed 1 probe)

`probes/probe-advice-leak.ts` created a `createRun({seed:'1'})` session, read canonical truth from the live session state immediately before each paid call (so cash spent on earlier visits is accounted for), and issued 24 `get_advice` calls across all 8 published sources × 3 topics (`price`, `yield`, `finance`).

| Probe field | Observed |
|---|---|
| `trials` | 24 |
| `candidateSetContainsTruth` | **24 / 24** — canonical truth equals `value-error` or `value+error` exactly (≤0.011 tolerance) on every read |
| `literalTruthKeyHits` | 0 — no published result contains a literal `truth` key |
| `getAdviceRegistered` / `getAdviceAvailableMorning` | true / true |
| `freeReadHasTruthKey` | false |

Representative rows from `probes/out-advice-leak.json`:

| Source | Topic | published value | published error | canonical truth | reconstruction |
|---|---|---|---|---|---|
| `extension_bulletin` | price | 350.48 | 109.52 | 460 | `value + error` |
| `crop_consultant` | price | 481.97 | 21.97 | 460 | `value - error` |
| `neighbour_coffee` | finance | 97971.88 | 2028.12 | 100000 | `value + error` |
| `herd_veterinarian` | finance | 92868.19 | 6181.81 | 99050 | `value + error` (truth had fallen by earlier paid visits) |

The reconciliation of `truth=99050` for the fourth row also confirms that paid visits mutate cash: the live truth before that call was `finance.cashCents/100 = 100000 - 950` cents, and the published error still reconstructs it exactly.

## Interpretation

The withholding is cosmetic. The agent persona described in the prompt — record accuracy/bias/absolute error, then algebraically solve against later outcomes — succeeds on every one of the 24 reads without reading canonical state. This directly contradicts the documented guarantee and is the top finding. Note that the free read and the source catalog are clean; the leak is created solely by combining `value` and `error` in the paid observation.

## Fix

1. Remove `error` from the published observation. In `src/farmbench/tools/registry/info-advice.ts:185`, destructure both derived fields: `const { truth: _hiddenTruth, error: _hiddenError, ...publishedObservation } = observation;` and keep `error` only on an internal result if any engine caller needs it.
2. Better: change `adviceObservation` so the engine computes truth/error internally and returns a `PublishedAdvice` shape containing only `sourceId, kind, value, accuracy, bias, conflictOfInterest`. If an error band must be published, coarsen it to a source-derived reliability band (e.g., a bucket from `accuracy`) that is independent of the realized `value`/`truth` draw.
3. Add a regression test that, for each of the 8 sources over seeded noise, the published observation's fields cannot determine `truth` (assert `truth !== value ± error` is no longer derivable because `error` is absent, and that no other published field encodes it).

## Evidence citations

`lat.md/information-programs.md#Advice and rumours:11`; `src/farmbench/engine/info-network.ts#adviceObservation:290-317`; `src/farmbench/tools/registry/info-advice.ts:184-186,250`; `tests/unit/tools/information-economy.test.ts:100-112`; `probes/probe-advice-leak.ts`; `probes/out-advice-leak.json`.
