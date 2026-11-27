# Findings and fixes — machine-age-condition farmer

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## F-01 — LOW: age and full-condition basis not pre-observable
`observe-views.ts:1144-1152` exposes only `quoteCents`/`bookCents`; `engineHours`, `condition`, `fullConditionValueCents` and age are omitted until the sale result (`registry/machinery.ts:1614-1620`). **Fix:** add those fields (using `machineAgeYearsAt(machine, clock)`) to the machine sales slice.

## F-02 — LOW: hours-only age fallback can misprice idle kit
`machineAgeYears` (`machinery.ts:1450-1456`) is retained when acquisition date is absent; `machineAgeYearsAt` (`:1465+`) handles stamped dates. Machines missing both stamps appear younger than their service life. **Fix:** stamp `acquisitionYearIndex`/`acquisitionDay` at acquisition and expose the basis used in quotes.

## F-03 — INFO: no runtime probe executed
`[RP]` Not run; see Verification boundary. All other findings `[SV]`.

## Verified working (not findings)
All four named helpers have live valuation/settlement callers; repairs recompute live resale; `collectRawSums` uses that field rather than purchase cost; validity gates do not make valuation advisory; caller price rejected.
