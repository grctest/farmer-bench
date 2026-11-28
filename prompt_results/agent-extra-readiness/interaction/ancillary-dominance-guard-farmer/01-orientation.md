# Stage 1 — Orientation

Do observation tools surface the ancillary cap, remaining dominance headroom and strike status before the agent acts?

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`: published per-phase and season caps; `lat.md/error-model.md`: rejections and three-strike lockouts.

## Source-verified

- `src/farmbench/engine/observe-views.ts#customHire:1093-1118` sets `capCents: state.extendedSystems?.ancillary?.incomeCents ?? null` (`:1106`) — that is **season income already booked**, not `phaseAncillaryCapCents` or remaining headroom. **[source-verified]**
- `buildObservation` has no failure/strike field; `runner/dispatcher.ts#ToolSession.failureCounts/lockedCalls:284-285` are internal. **[source-verified]**
- True headroom is computed only inside `finance.ts#record_ancillary_income:2149-2155` and returned in the call envelope (`:2370-2378`). **[source-verified]**

## Verdict

**Partial.** The agent can enumerate offers but cannot plan repeated calls against remaining headroom; the one field named `capCents` mislabels earnings (F1).
