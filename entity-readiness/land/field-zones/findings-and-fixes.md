# Findings and fixes — field zones (`field state`)

Severity-ranked. All claims are source-verified against current `src/farmbench` unless marked otherwise. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

### F-05 — Zone builders and createFieldZones are absent or caller-free [High]

- **Evidence:** `createFieldZones` has zero matches in src/farmbench. `field-zones.ts#buildFieldZonesFromSamples` and `#buildFieldZonesFromPlan` have no callers; `#describeFieldZones` (which alone calls `fieldZonesYieldFactor`/`rollupZoneScalars`) has no callers and its doc references a nonexistent get_zones tool. Zones in realism_v1 come only from `scenario.ts#buildSingleZoneForField`/`#buildCloneHalfZonesForField` at opening.
- **Impact:** The agent cannot sample, plan, commit or roll back zones; the advertised spatial zone entity is opening-seeded state, not an operable loop.
- **Exact fix:** `src/farmbench/tools/registry/advanced-systems.ts` — add a `set_field_zones` tool that calls `field-zones.ts#buildFieldZonesFromSamples`/`#buildFieldZonesFromPlan`, validates through `assertFieldZones`, writes zones+zoneSoils+zoneHistories atomically, and register it in `src/farmbench/tools/registry.ts`; retire or wire `describeFieldZones` into `get_management_zones`.
- **Positive regression scenario:** A valid 3-zone plan commits bounded zones with matching acres; get_management_zones and NAV zone lines reflect it; a second season retains zoneSoils/zoneHistories.
- **Negative regression scenario:** An out-of-range yieldPotentialPct>200 or acres mismatch returns a specific validation code and leaves field.zones byte-identical.

### F-13 — Documented land-rights and lease advisory helpers have no live caller [High]

- **Evidence:** `parcel-transfers.ts#drainageAssessmentCents`, `#seedProductionContractCents`, `#practicePremiumCentsPerAcre`, `leases.ts#cropShareSettlementCents`, `lease-engine.ts#leaseEarlyTerminationCents`, `#leaseImprovementCompensationCents`, `programs.ts#crpEnrollmentEffects` — grep finds definitions only (plus public-barrel re-exports for cropShareSettlementCents/crpEnrollmentEffects); no engine or tool call site.
- **Impact:** Advertised drainage assessments, seed-production premiums, practice premiums, crop-share cents, early-termination/improvement compensation and CRP enrolment effects have no production path; the prompts ask to prove or disprove them and source disproves.
- **Exact fix:** Either wire `src/farmbench/engine/parcel-transfers.ts#drainageAssessmentCents/#seedProductionContractCents/#practicePremiumCentsPerAcre`, `engine/leases.ts#cropShareSettlementCents`, `engine/lease-engine.ts#leaseEarlyTerminationCents/#leaseImprovementCompensationCents` and `engine/programs.ts#crpEnrollmentEffects` into named public tools/Night paths with state-derived inputs, or remove them from the implementation map and mark them explicitly unimplemented in `plan-prompt/land-0*.md`.
- **Positive regression scenario:** After wiring, each helper posts or prices exactly one state change reachable from a registered tool and appears in observation/NAV.
- **Negative regression scenario:** Calling the tool with an invalid rate or missing prerequisite returns a specific rejection code and leaves state byte-identical.

### F-06 — Prompt-note defects are stale in current source [Medium]

- **Evidence:** Prompt note claims renegotiations are stored accepted|refused so `expireRentRenegotiations` never sees pending; source `tools/registry/land-auctions.ts#request_rent_renegotiation` stores status:"pending" (l.641) with a 14-day deadline and `lease-engine.ts#expireRentRenegotiations` transitions pending->expired (l.1377-1388). Prompt note calls `leases.ts#leaseNoticeRequiredDay`/`#missedNoticeRecurrenceDay` advisory with no engine callers; source shows live calls at `lease-engine.ts#1197` and `#1244`.
- **Impact:** The audit narrative asserts defects that current code does not have; a reader may "pass" a non-defect or miss the real behavior.
- **Exact fix:** Update `plan-prompt/land-0*.md` notes (documentation only) to state that pending renegotiations and notice-day helpers are live; no source change is required for these two specific claims.
- **Positive regression scenario:** A pending request reaches its decision deadline and is expired once with a notice; a day-185 renewal uses leaseNoticeRequiredDay and missedNoticeRecurrenceDay.
- **Negative regression scenario:** A decided or expired request is not re-expired and rent is not re-mutated by `decide_rent_renegotiation`.

### F-12 — Missed-notice renegotiation expiry uses pending status (verified live) [Medium]

- **Evidence:** `lease-engine.ts#expireRentRenegotiationsForState` is the state-level sweep (l.1413) and is called from `financial-lifecycle.ts#343`; requests are stored pending in `land-auctions.ts#641` with a 14-day deadline from `#rentRenegotiationDeadline`.
- **Impact:** Not a defect: the renegotiation deadline/expiry loop is live and specific. Recorded here because the prompt note asserts the opposite; agents cannot treat the path as dead.
- **Exact fix:** No source fix. Keep `lease-engine.ts#decideRentRenegotiationForState` as the single decision writer and preserve ALREADY_DECIDED/UNKNOWN_REQUEST codes.
- **Positive regression scenario:** A pending request decided on day < deadline applies the priced rent once and returns accepted/refused.
- **Negative regression scenario:** A request past its deadline returns ALREADY_DECIDED/expired and does not change rent or standing.

### F-08 — History helpers are caller-free and invariants do not guard history [Medium]

- **Evidence:** `field-history.ts#withFieldAndZoneHistory`, `#withZonedHistory`, `#withFieldZoneHistories`, `#withPlantingHistoryQuality` have no callers; harvest writes use `crop-completion.ts#withFieldHistory` (l.2108/2132). No fieldHistory/zoneHistory ordering or duplicate check exists in any `state/invariants*.ts`.
- **Impact:** Stage 2/11 history-merge helpers in the prompt are advisory-only; a duplicated or out-of-order history entry would not be rejected by assertStateInvariants.
- **Exact fix:** `src/farmbench/engine/state/invariants.ts` — add a bounded-history check asserting <=4 records, strictly increasing yearIndex and no duplicate crop/year; wire `withFieldAndZoneHistory` into `crop-completion.ts#2108` as the single harvest writer.
- **Positive regression scenario:** A fifth harvest drops the oldest record and invariants pass; a zoned field merges one entry per harvest with no duplication.
- **Negative regression scenario:** A hand-injected duplicate yearIndex or 5+ records fails assertStateInvariants with a specific label and does not reach scoring.

### F-10 — Observation does not expose parcel-level features or auction soil class [Medium]

- **Evidence:** `tools/registry/observability.ts#get_field_status` exposes field.soilClass, soil state, drainage, zones and fieldHistory but not parcel features; `tools/registry/land-auctions.ts#get_land_auctions` exposes acres/opening/reserve/rent but no soilClass or flood/program flags.
- **Impact:** Stage 1/10 claims that observations disclose flood risk, program eligibility, yard/shed/hopper and A+ soil are not met for the parcel entity.
- **Exact fix:** `src/farmbench/tools/registry/observability.ts#get_field_status` and `#get_land_auctions` — join catalog parcel features and soilClass into each row from `context.catalog.parcels`.
- **Positive regression scenario:** get_field_status on F-001 shows home_yard/shed/hopper and soil class B; get_land_auctions shows soil A for hill_quarter.
- **Negative regression scenario:** A field with no parcelId returns rows without feature keys (no crash, no fabricated labels).

Shared advisory helpers with no live caller are findings, not passes. The prompt's two stale notes are recorded as F-06/F-12. No source, test, catalog, config or `lat.md/` file was modified.
