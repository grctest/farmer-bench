# Stage 2 — Agritourism

**Question:** can an agent host a seasonal paying event through the public tool, including the >20-head insurance gate? Intent: `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` — "requires an active non-crop policy above 20 heads", "pays a standing-scaled gross and books labour in separate balanced postings"; `lat.md/compliance-trade.md#Compliance and trade integrity#Compliance filings`.

## What works now

- `offer_agritourism` is registered (`src/farmbench/tools/registry/diversification.ts:28-65`, phase `M/A/E`) and routes to `hostAgritourism` (`src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`, `:215-349`). All four offerings from `AGRITOURISM_OFFERINGS` (`:21-62`) are published with season windows, per-head prices, labour minutes, max heads and standing deltas.
- Season gate (`:230-235`), capacity gate against `offering.maxHeadsPerDay` (`:223-229`), and standing-scaled gross (`:281-285`) work. Labour is booked in separate balanced ledger postings to `custom_work`/`cash` (`:305-317`), and neighbour standing is adjusted (`:318-323`).
- **DA-1 FIXED:** the >20-head gate now uses `nonCropCoverageForAgritourism(state, heads)` (`src/farmbench/engine/diversified-enterprises.ts:15, 237`), imported from `src/farmbench/engine/programs.ts:682-702`. That helper decodes every `noncrop_policy:` application with `decodeNonCropPolicy` and checks `policyActive(renewalDay, day, nonCropReEnrolledDay(...))` from `src/farmbench/engine/non-crop-insurance.ts#policyActive`. Crop policies no longer satisfy it. Probe: with only `enroll_non_crop_policy('LIAB-1')` (default `renewalDay: 365`, `src/farmbench/tools/registry/insurance.ts:598-645`), `offer_agritourism({offeringId:'u_pick', heads:30})` at day 151 returns `OK` with revenue 51,300¢.
- **DA-6 enabling-tool FIXED:** the `INSURANCE_REQUIRED` rejection now carries `data: { enablingTool: 'enroll_non_crop_policy' }` (`src/farmbench/engine/diversified-enterprises.ts:238-243`), propagated by the registry wrapper (`diversification.ts:58-62`).
- **DA-7 spam control FIXED:** per-day `MAX_AGRITOURISM_HEADS_PER_DAY = 80` and `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY = 8` (`diversified-enterprises.ts:131-133`) are enforced against already-booked events that day (`:244-277`). Probe: two 30-head `u_pick` events (60 heads) succeed; a third 30-head event returns `CAPACITY_EXCEEDED` with `bookedHeads: 60, maxHeadsPerDay: 80, ownerHours, maxOwnerHoursPerDay: 8`.
- The lifetime `MAX_AGRITOURISM_EVENTS = 40` cap (`:125, 278-280`) is real: the full-year probe logged exactly 40 successes then `RECORD_CAP_EXCEEDED`.

## What is broken or missing now

- `get_non_crop_insurance` reports `NO_LOSS_RECORD` for a healthy enrolled policy with no loss evidence (`insurance.ts:515-528`); it verifies coverage but is not a plain "am I covered?" status response. `get_insurance_status` covers that need instead.
- A `renewalDay` earlier than the event day lapses the policy via `policyActive` unless re-enrolled (`non-crop-insurance.ts:144-155`); `enroll_non_crop_policy` defaults to 365 so the common path is safe, but a caller choosing an early renewal day can silently lose coverage for later events. No notice is emitted on the agritourism path when this happens.
- No per-day notice explains the 40-event lifetime cap when the 41st event is rejected (`RECORD_CAP_EXCEEDED` has no data), so the agent may keep retrying.

## Exact fixes

- Add `data: { maxEvents: MAX_AGRITOURISM_EVENTS, enablingTool: 'get_enterprise_status' }` to the `RECORD_CAP_EXCEEDED` result (`diversified-enterprises.ts:278-280`).
- When `nonCropCoverageForAgritourism` finds a policy but `policyActive` is false, return `INSURANCE_LAPSED` with `enablingTool: 'enroll_non_crop_policy'` and the policy id instead of a generic `INSURANCE_REQUIRED`.
- Document in `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` that the gate reads `noncrop_policy:` applications (not `state.insurance.policies`), matching the now-fixed implementation.
