# Findings and fixes — nuisance complaints

No Critical, High or Medium findings. Three Low findings, all source-verified.

## FB54-L1 — Fixed 7-day dedup collapses repeat nuisances

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/community.ts:1431` (causal), `:1282` (wildlife)
- Why: A new causal or wildlife complaint is suppressed if a notice of the same code exists with `day > clock.day - 7`. A genuine repeat nuisance inside a week is silently dropped, so standing does not keep falling for a persistent problem.
- Exact fix: Dedup on the notice id plus an escalating per-signal key (e.g. kind + field + severity bucket) instead of a blanket 7-day window, or accumulate magnitude rather than skipping.
- Regression scenario (positive): the same causal signal on days 10 and 12 produces two complaints with increasing magnitude.
- Regression scenario (negative): replaying the same day twice still files exactly one complaint.
- Re-verified: `src/farmbench/engine/community.ts:1431-1436` (causal) and `:1281-1287` (wildlife)
  (source-verified). Scope correction: the same fixed 7-day dedup also guards security-alarm
  complaints at `:1330-1335`, so a third path inherits the collapse.

## FB54-L2 — Standing lever only affects neighbour-gated channels

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/community.ts:142`, `:150`; applied at `src/farmbench/tools/registry/community.ts:178` and `src/farmbench/tools/work-order-planning.ts:546`
- Why: The price/term multipliers are read only where the affected neighbour is the counterparty. Elevator, coop and commodity spot prices ignore neighbour standing, so the economic reach of a complaint is narrower than the persona implies.
- Exact fix: Thread a farm-wide community modifier into the general sale/quote paths (or document explicitly that it is neighbour-only).
- Regression scenario (positive): a hostile neighbour quotes worse terms on `trade_with_neighbour` than an ally.
- Regression scenario (negative): a spot grain sale price is unchanged by neighbour standing (as today), proving no double count.
- Re-verified: `src/farmbench/engine/community.ts:142-153` and the neighbour-gated callers
  `src/farmbench/tools/registry/community.ts:178-179,439,1009`,
  `src/farmbench/tools/work-order-planning.ts:546` (source-verified).

## FB54-L3 — Non-drift event complaints target the first neighbour

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/community.ts:1402` (and `:1292` wildlife fallback)
- Why: Only `drift` and `runoff` route to `nearestSensitiveNeighbour`; odour, noise and trespass events target `neighbours[0]`, so causality is arbitrary for those kinds.
- Exact fix: Route each kind to a plausible neighbour (e.g. odour → nearest, noise → nearest, trespass → neighbour adjacent to the field) via a kind→selector map.
- Regression scenario (positive): an odour event docks the nearest neighbour, not the first in the list.
- Regression scenario (negative): with one neighbour, all kinds target it as today.
- Re-verified: `src/farmbench/engine/community.ts:1399-1402` (events) and `:1291-1292` (wildlife
  fallback) (source-verified).
- Improved fix: the kind-specific selector already exists as `complaintTargetForKind`
  (`community.ts:960-983`, used by causal night signals: noise -> nearest town, trespass ->
  nearest farm/town, otherwise nearest sensitive neighbour). Reuse it in the event loop instead of
  writing a second kind->selector map.

---

## Enhancement pass summary

- FB54-L1: **Corrected (scope)** - dedup also at `community.ts:1330-1335` (security alarms).
- FB54-L2: **Confirmed** - `community.ts:142-153`; callers `registry/community.ts:178-179,439,1009`,
  `work-order-planning.ts:546`.
- FB54-L3: **Confirmed** - `community.ts:1399-1402,1291-1292`; fix improved to reuse
  `complaintTargetForKind` (`:960-983`).
- Counts: confirmed 2, corrected 1, invalidated 0, new 0. Verdict unchanged: Fully functional.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB54-L1 | Low | OPEN | The fixed 7-day dedup still guards all three paths: wildlife `src/farmbench/engine/community.ts:1281-1287`, security `:1330-1335`, causal `:1431-1436`. No register fix. |
| FB54-L2 | Low | OPEN | `communityStandingMultiplier`/`communityTermsMultiplier` (`community.ts:142-153`) are still read only at neighbour-gated sites (`tools/registry/community.ts:178-179,439,1009`; `tools/work-order-planning.ts:546`); spot/elevator/coop paths ignore standing. No register fix. |
| FB54-L3 | Low | OPEN | Event complaints still route drift/runoff to `nearestSensitiveNeighbour` and every other kind to `neighbours[0]` (`community.ts:1399-1402`); wildlife fallback `:1291-1292`. `complaintTargetForKind` (`:960-983`) exists and is used for causal signals (`:1440`) but not by the event loop. No register fix. |

Counts: 3 dispositioned - 0 fixed, 0 duplicate, 0 by-design, 0 deferred, 3 open, 0 needs-runtime.
<!-- closure-pass:end -->
