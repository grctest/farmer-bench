# Findings and fixes - integrated two-enterprise farmer

Source-only audit; no runtime probe. F19-01 is treated as resolved per the prompt (pollination settlement at harvest).

## F19-02 (Medium) - Forage budget alerts do not bind to actual herd consumption/ration state

- Claim (source-verified): `forageBudgetClosure` (`src/farmbench/engine/forage.ts:1610`) computes cover from `availableForageKg` (`:1535`) against `winterStoredForageDemand` and a static `dailyForageAllowanceKgPerHead(speciesId)`; `forageCoverDays` (`:1549`) uses the same allowance. Neither reads the herd's persisted ration, feed reserves, or actual consumption. `forageAlerts` (`:1682`) therefore warns on a paper budget rather than on what the herd will actually eat or has already eaten.
- Effect: an agent can be over- or under-warned - e.g. after feeding silage all winter, the alert still assumes the nominal allowance, and a herd on a different ration is mis-sized. The two-enterprise loop's shared input signal is not state-bound.
- Fix: derive the daily need from `herdSufficiency`/`evaluateRation` (the same module the tick uses) and subtract recorded consumption from the herd reserve seam in `forageBudgetClosure`; keep the static allowance only as a pre-herd fallback and label its basis.
- Positive regression: after feeding stored forage for N days, cover head-days drop by the consumed amount and the alert severity tracks the real reserve.
- Negative regression: with no livestock, the budget read still returns the documented zero-demand basis and no alert.
