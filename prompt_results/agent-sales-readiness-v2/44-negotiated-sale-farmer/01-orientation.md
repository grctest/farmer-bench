# 01 — Orientation

**Question.** Do observation and reputation reads expose the counterparty profile while hiding the reservation price?

**Answer.** Partly. Session and standing reads expose the counterparty and the accepted band, and redact the reservation. The *entry point* — that a negotiated sale exists — is not exposed by `get_observation`.

## What works

- `get_negotiation_status` projects through `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`.
  `lat.md/tool-domains.md#Negotiation session redaction` states the contract: reservation absent, everything else inspectable.
- Public session shape (probe, seed 1): `id, counterpartyId, counterpartyKind, subjectKind, subjectId, status, openedYearIndex, openedDay, expiresYearIndex, expiresDay, maxRounds, relationshipScore, relationshipFactor, markCents, acceptedBand, offers, agreedPriceCents`.
  `reservationPriceCents` is absent and the probe's substring check (`JSON.stringify(publicSession)` contains the string `reservation` or the persisted value) is **false**.
- Counterparty standing is real and readable: `open_negotiation` resolves it through `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts#getBuyerStanding`) and returns `standingSource`, `resolvedReputationKey`, `relationshipScore`, and `ignoredArgs`. A buyer profile always binds to `COUNTERPARTY.elevatorStaff` so it prices the same standing the elevator outlet does (`lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md#Elevator and freight`).
- Exposure: `get_negotiation_status`, `open_negotiation`, `make_negotiation_offer`, `settle_negotiated_sale`, `withdraw_negotiation`, `reopen_negotiation` are all registered (`listTools`) and available on day 1 morning (`availableToolsForState`) — probe section 1.
- `open_negotiation` publishes `acceptedBand` (`minCents/maxCents/minMultiple/maxMultiple`) from `negotiatedSaleBand`, so the agent can see the hard band without seeing the reservation.

## What is broken or missing

- **No observation guidance (finding F-03).** `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` never mention negotiation. Seeds-1 probe on a state with a US No. 3 corn lot:
  - `opportunities` filtered to "negotiat" → `[]`
  - `JSON.stringify(observation)` contains `open_negotiation` → **false**
  - `JSON.stringify(observation)` contains `settle_negotiated_sale` → **false**
  - `sales.saleableLots[].enablingTool` → `sell_spot` only
  The `negotiation` opportunity definition exists in `src/farmbench/engine/profit-opportunities.ts` (`id: 'negotiation'`, `tool: 'open_negotiation'`) but is not projected into this state's observation. An agent that reads only the observation cannot discover the negotiated-sale route.
- **Counterparty standing read is not per-session in observation.** `observation.reputation` exists, but the probe shows no negotiation slice tying session id → counterparty balance. The agent must call `get_negotiation_status` itself.

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **partial** — redaction holds, discovery fails.

