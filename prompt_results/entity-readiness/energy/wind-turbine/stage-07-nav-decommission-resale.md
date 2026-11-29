# Stage 7 — NAV, decommission and resale — Wind turbine

Gate classification: **Fully functional**.

## Claim under audit

Verify 60% resale share, decommission liability and condition reach NAV once; no double count.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` (liability, `diversification.ts:610-611`); `retire_enterprise` target energy (:675-747) |
| Registration + availability predicate | requires existing sites |
| Handler | structure `resaleValueCents = round(capital × 0.6)` (:671); liability stamped (:604-606) |
| Engine mutation | discharge once on divestiture (:697-747) |
| Scheduler / Night caller | scoring at reflection |
| Persisted state + invariants | liability ≥0 (`invariants-extra.ts:261`); `structureWriteDownCents` (`scoring.ts:285,346`) |
| Observation / alert | `decommissionLiabilityCents`, `navDeltaCents` (:698-705) |
| Ledger / NAV settlement | payable at conversion; release at divestiture |
| Exact source symbols | `diversified-enterprises.ts:264,266,604-606,671`; `scoring.ts:285,346,757,1484`; `diversification.ts:675-747` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 60% resale basis | :264,671 | source-verified | PASS |
| 2 | liability in NAV | status :610-611; ledger payable | source-verified | PASS |
| 3 | condition write-down once | `scoring.ts:285,346` | source-verified | PASS |
| 4 | crop NAV removed | `energyUse` seam :651-656 | source-verified | PASS |
| 5 | discharge seam exists | `diversification.ts:675-747` | source-verified | PASS (WI-01 resolved) |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

WI-01 (resolved). No open finding.

## Stage verdict

Wind NAV and decommission are single-sourced and dischargeable. Evidence class: **source-verified**; no dispatcher probe.
