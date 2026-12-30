# 02 — Reachable: discovery and interaction

Question: can an agent discover `neighbour-orchard` and start the documented interaction through public tools with no hidden state or caller-forged values?

## Discovery

| Route | Tool / symbol | What the agent sees for `neighbour-orchard` | Class |
|---|---|---|---|
| Community status | `get_community` → `src/farmbench/engine/community.ts#communityReport` | `neighbours[]` row: id, name, kind, standing, pricedStanding, donatedPoints, band, complaints, distanceKm, bearing, sensitiveCrop, waterBody | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts#projectExternalities` → `externalities.neighbours[]` and `externalities.community` (`communityObservationBlock` includes `standingLedger`) | same persisted fields; `community` reports average standing/band and complaint chain | source-verified |
| Reputation graph | `get_reputation` with `counterpartyId: 'neighbour:neighbour-orchard'` | neighbour standing, terms multiplier, band, complaints, kind, `counterpartyKind`, `source: 'community'` | source-verified |
| Drift risk | `get_drift_risk` | includes `neighbours` (the community standing list), `cropNeighbours`, `driftComplaintRisk`, `sprayDriftDecision`, `waterSetback` | source-verified |

Availability: `availableToolsForState` (`src/farmbench/tools/registry.ts#availableToolsForState`) applies only the phase index and `isAgentAdmitted` for these tools. `get_community`, `get_reputation` and `get_drift_risk` are phase `*`, so they are available at every phase of the opening state. None is hidden behind a domain prerequisite, capacity, inventory or cash.

`get_reputation` caveat: the bare catalog id `neighbour-orchard` (without the `neighbour:` prefix) is not a key in `state.reputation.counterparties`. The handler falls through to `getCounterpartyReputation` and returns `defaultCounterpartyReputation()` (score 50, band `neutral`, reason `no history`) even after `neighbour-orchard`'s standing has moved. This is finding **OR-03** (Medium). The advertised/prefixed key works.

## Interaction entry points

| Interaction | Tool (`phase`) | Reachability from opening | Class |
|---|---|---|---|
| Neighbour trade | `trade_with_neighbour` (`M/A/E`) | unconditional except neighbour existence and kind ∈ `TRADE_COUNTERPARTY_KINDS` = `['farm','beekeeper']`; `neighbour-orchard` is `farm`, so reachable. Buy needs `cashCents >= total`; sell needs inventory lot | source-verified |
| Equipment share | `share_equipment` (`M/A/E`) | needs an owned machine (`state.machinery.machines` non-empty at opening) and a neighbour id; reachable | source-verified |
| Return share | `return_equipment` (`M/A/E`) | needs an open loan; reachable only after a share | source-verified |
| Complaint (farm→neighbour) | `file_complaint` (`M/A/E`) | unconditional given neighbour exists and kind ∈ `COMMUNITY_COMPLAINT_KINDS` | source-verified |
| Respond to complaint | `respond_to_complaint` (`M/A/E`) | needs a persisted complaint record or complaint notice on the farm; otherwise `UNKNOWN_NOTICE` | source-verified |
| Donation | `donate` (`M/A/E`) | **not reachable for orchard by design**: `DONATION_COUNTERPARTY_KINDS = ['food_bank','town']`; `donationPreconditions` returns `INVALID_COUNTERPARTY` with `validKinds` and `enablingTool: 'get_community'` | source-verified |
| Lease / lessor | `negotiate_lease` (`M/A/E`) | not an orchard path. The opening lease's lessor is `landlord-hansen` (`scenario.ts` stamps `landlordId: NAMED_LANDLORD_ID`), and `landlordReputationKey` resolves `lease.landlordId`. Orchard is a neighbour, not the lessor | source-verified |
| Co-op delivery | `deliver_to_coop` (`M/A/E`) | requires `state.extendedSystems.coop`; orchard is not the co-op counterparty (`neighbour-coop` is) | source-verified |

## Reachability limits found

1. `get_drift_risk` advertises a `bufferM` argument in its description and the handler reads it, but the exported schema does not contain `bufferM`; `validateToolArgs` rejects it (`must NOT have additional properties`). An agent cannot use the advertised mitigation readout through the public schema.
2. `trade_with_neighbour` accepts the `counterparty_id` alias at validation (it is in the fallback alias surface) but the handler reads only `neighbourId`/`neighbour_id`; `normalizeToolArgKeys` maps `counterparty_id` to `counterpartyId`, not `neighbourId`. A caller using the advertised alias gets `UNKNOWN_NEIGHBOUR` even though validation admitted the call.
3. `get_drift_risk` accepts `field_id` but only uses it for `waterSetbackGate`; the risk number itself is farm-wide, so the tool cannot answer "what is the drift risk for this field?" when different fields sit near different neighbours.

## Stage 2 verdict

Discovery and the core interaction routes are reachable for `neighbour-orchard`. Two advertised arguments are not usable end-to-end, and the bare-id reputation lookup misreports neutral standing. No hidden-state prerequisite blocks the documented trade/complaint flows.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Agent can discover `neighbour-orchard` via status tool | yes (`get_community`, observation) | source-verified |
| Agent can discover standing band | yes via `get_community`/observation (prefixed `get_reputation` also) | source-verified |
| Documented neighbour interaction reachable | yes (`trade_with_neighbour`, `file_complaint`, `share_equipment`) | source-verified |
| Enabling tools disclosed on failure | yes (e.g. `INVALID_COUNTERPARTY` carries `get_community`, `UNKNOWN_NOTICE` for missing complaint) | source-verified |
| Caller-forged economics blocked | buy/sell price is derived from persisted standing, not an argument; `share_equipment` fee is derived and echoes caller `feeCents` | source-verified |
| Advertised args accepted | **no** (`get_drift_risk.bufferM`; `trade_with_neighbour.counterparty_id`) | source-verified (static validation) |
| Bare-id `get_reputation` accurate | **no** — fabricated neutral 50 | source-verified |
