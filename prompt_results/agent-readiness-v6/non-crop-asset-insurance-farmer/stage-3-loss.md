# Stage 3 — Loss

A documented peril's loss is derived from persisted incident/event/asset state, and a caller `lossCents` hint is clamped to that state-derived ceiling. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | claim/quote tools accept `incidentId`/`eventId` and optional `lossCents` |
| Reachable | Pass | incidents/events/insured assets exist in state |
| Executed | Pass | `resolveNonCropLoss` (non-crop-insurance.ts:608-634) clamps hint to evidence |
| Effective | Pass | derived loss is the payout base; caller cannot inflate it |
| Observable | Pass | quote/claim results publish `lossSource`, `lossReference`, `documentedLossCents`, `clamped` |
| Settled/durable | Pass | one settled-claim marker per evidence reference/year |
| Repeatable | Pass | `NO_LOSS_RECORD` when no evidence; duplicate refused |

## Complete trace

- **Public tool / schema:** `registry/insurance.ts` claim/quote handlers with args `policyId`, `incidentId`/`eventId`, `lossDay`, `lossCents` (hint), `reportedDay` (ignored).
- **Registration / predicate:** `insuranceToolEntries` → `TOOL_REGISTRY`.
- **Handler:** `registry/insurance.ts:764`, `:1051` call `resolveNonCropLoss(state, policy, hint, {incidentId, eventId})`.
- **Engine mutation:** `deriveNonCropLossCents:537-605` derives from `INCIDENT_PLAYBOOKS.lossPerDayCents × elapsed`, active event loss, or insured asset value; `resolveNonCropLoss:608` caps the hint with `Math.min(hint, evidence.lossCents)` and flags `clamped`.
- **Scheduler / Night:** loss evidence is created by events/incidents (see 113 stage 1).
- **Persisted state / invariants:** incidents, events, machinery/structure values; `invariants-insurance.ts`.
- **Observation / alert:** evidence source/reference published in result data.
- **Ledger / NAV:** no cash until the claim posts (stage 4).
- **Source symbols:** `non-crop-insurance.ts#deriveNonCropLossCents:537`, `#resolveNonCropLoss:608`; `registry/insurance.ts:764`, `:1051`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `claimNoticeMet`, `noticedLossDay`, `underwriterInspection` (0 callers), `indemnityCentsFromPolicy`. Historical stage analysis above is retained.
