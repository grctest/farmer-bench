# Stage 1 — Orientation

The agent should see the ancillary cap, remaining dominance headroom and strike status before calling ancillary tools.

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income` describes the dominance guard and phase caps; `lat.md/error-model.md` describes strike/lockout surfacing.

## Source-verified

- The public settlement tool returns full headroom data *after* a call: `grossCents`, `recordedCents`, `cappedCents`, `dominanceTripped`, `dominanceBlocked`, `phaseCapCents`, `remainingPhaseCapCents`, `seasonIncomeCents`, `seasonCapCents`, `remainingSeasonCapCents` (`tools/registry/finance.ts#record_ancillary_income:2357-2373`).
- The ambient observation does **not** expose headroom. `engine/observe-views.ts#customHire:1093-1109` publishes offers and sets `capCents: state.extendedSystems?.ancillary?.incomeCents ?? null` (`:1106`) — that value is *booked income*, not the phase cap or remaining headroom, despite the field name. `buildObservation` has no strike/failure-count view (`dispatcher.ts#ToolSession.failureCounts:284` is internal).

## Consequence

An agent can only learn the cap by making a call and reading its result; before acting it sees a misleading `capCents` and no strike status (F1).
