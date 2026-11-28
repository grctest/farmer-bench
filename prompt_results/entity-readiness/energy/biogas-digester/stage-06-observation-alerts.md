# Stage 06 — Observation and alerts — biogas digester

Gate classification: **Partially functional** (F-BG-01).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `digesterStatus` discloses gate, head, condition, due day, lots, next tool | `tools/registry/diversification.ts:565-601` |
| source-verified: `energyExport` slice emitted when meter or NAV delta positive | `engine/observe-views.ts:1063-1071` |
| source-verified: slice sets `digesterAnnualRevenueCents = digesterNavDeltaCents()` (200,000¢) | `engine/observe-views.ts:1069` |
| source-verified: true annual revenue is 1,000,000¢ from state record | `engine/diversified-enterprises.ts:284`; `diversification.ts:586-587` |
| source-verified: enabling tools `settle_biogas_revenue` / `apply_digestate` published | `diversification.ts:596-599`; `diversified-enterprises.ts:1133` |

## Full implementation trace

**Public tool/action.** `get_observation` (`engine/observe-views.ts#buildObservation`) and `get_enterprise_status` (`tools/registry/diversification.ts`).

**Registration/availability.** Both are provider-visible; status is phase `*`, observation read-only.

**Handler → engine mutation.** Observation builds `slices.energyExport` with `exportMeterKwh`, tariff, credit and `digesterAnnualRevenueCents` taken from `digesterNavDeltaCents()` rather than the flat payment. This is F-BG-01: an agent reading observation sees 200,000¢ where 1,000,000¢ is the contracted cash. `digesterStatus` itself is correct and names the next enabling tool.

**Scheduler/Night.** Observations rebuilt each call from persisted state; no stale cache claimed.

**Persisted state/invariants.** Read-only; no mutation.

**Observation/alert.** Gate shortfall, last settled year and digestate lots are disclosed; rejection codes (`SCALE_NOT_MET`, `ALREADY_SETTLED`, `NO_DIGESTATE_INPUT`) carry actionable enabling tools.

**Ledger/NAV/settlement.** Mislabel is disclosure-only; no extra cash posts from the observation path.

## Conclusion

Status is complete but the shared observation slice conflates NAV delta with flat revenue (F-BG-01). Partially functional. Evidence class: **source-verified**; no dispatcher probe.
