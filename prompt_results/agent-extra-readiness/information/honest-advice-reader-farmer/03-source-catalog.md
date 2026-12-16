# Stage 3 — Source catalog

Question: trace `PUBLISHED_ADVICE_SOURCES`; is every catalogued source's hidden truth withheld before it reaches the tool layer?

## What works

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` is a closed table of eight sources (neighbour, extension, consultant, vet, lender, dealer, analyst, paid weather service). Each row is `id/kind/accuracy/bias/costCents/lagDays/ownerHours/sellsRecommendation`; there is no truth, noise or outcome field to leak (source-verified).
- `adviceSource` throws `RangeError` for an unknown id, and `get_advice` converts that into an `UNKNOWN_ID` tool result with the available ids (`info-advice.ts` lines ~436–445), so a caller cannot probe a non-catalogued source.
- Every source is advertised with the same published terms in the observation (Stage 1).

## What is broken or missing

- Nothing at the catalog layer. The leak is downstream: the handler computes `truth` per topic and feeds it into `adviceObservation`, and for weather topics republishes it (F2).

## Evidence

- Source-verified: `info-network.ts` lines 51–143 and `info-advice.ts` lines 362–378.
