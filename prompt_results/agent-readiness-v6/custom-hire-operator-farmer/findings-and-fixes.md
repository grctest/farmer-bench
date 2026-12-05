# Findings and fixes — 26 custom-hire operator

All **source-verified** (runtime not re-probed). Prior leads: F26-01 verified fixed; F26-02 mostly not reproduced (see F26-02). New findings numbered F26-03…F26-07.

## F26-03 — High — `accept_custom_job` settles revenue without performed work (delivery gate absent)

- Evidence: `acceptCustomJob` (`src/farmbench/engine/custom-job-market.ts:329`) posts net revenue whenever gates pass; the only delivery proof is best-effort `customJobFieldEffect` (137–202), which (a) only runs when `completed && daysLate===0`, (b) looks up a field by `offer.clientId` (`neighbour:<id>` for neighbour offers, `custom-job-market.ts:149–152`) — field ids/parcelIds do not match that shape, so the work order is normally null — and (c) still posts cash when capacity/field lookup fails. No machine binding, fuel, wear, or labour is required or charged. Contrast `record_ancillary_income`, which requires `completedHarvestWorkEvidence`. Deadlines are recomputed from the current clock in `publishedCustomJobOffers`, so expiry can never occur.
- Fix: In `acceptCustomJob`, require work evidence before posting (reuse `completedHarvestWorkEvidence` semantics: a completed machine-bound order, or a contractor-booking work order created by `customJobFieldEffect` bound to the *client's* field id passed/stored on the offer). Store a real `fieldId` on neighbour offers (neighbour parcel/field mapping in scenario state) instead of matching on `neighbour:<id>`. Persist offer publication day so `deadlineDay` is absolute; derive `daysLate = max(0, today − deadline)`.
- Positive regression: offer on a neighbour field with a completed bound harvest order → accept posts net revenue once, field effect visible, second accept → `ALREADY_ACCEPTED`.
- Negative regression: accept with no completed work → `NO_WORK_EVIDENCE` (new), zero ledger entries; accept after the absolute deadline → liability + standing hit computed from clock, not caller input.

## F26-04 — High — Completion/lateness (and record-path costs) are caller-trusted

- Evidence: tool wrapper forwards caller `completed`/`daysLate`/`hours` (`src/farmbench/tools/registry/market-channels.ts:1252–1262`); omitting them defaults to clean/on-time, avoiding `customWorkLateLiabilityCents`, the 25% failure charge, and standing hits. `record_ancillary_income` likewise reads caller `completed`/`daysLate` (finance.ts:2575–2584) and caller `fuelCents/laborCents/wearCents/travelCents` defaulting to 0, so margin is whatever the caller declines to report.
- Fix: Remove `completed`/`daysLate` from both handlers' accepted inputs (echo in `ignoredArgs` if supplied); derive completion from work-order evidence and lateness from persisted offer deadline vs clock. Derive record-path costs from engine truth where available (fuel via `machineFuelBurnL` on the evidence order, wear via `applyMachineWear` delta) and treat caller costs as advisory echoes.
- Positive regression: completed on-time evidence → full capped revenue, `liabilityCents=0`, standing +1.
- Negative regression: evidence completed 3 days after deadline (clock-derived) → liability `round(promised × (0.25+0.3))` charged even with `daysLate:0` supplied (echoed as ignored); failed/no evidence → refused or 25% charge + standing hit.

## F26-05 — High — Caller-authored offers + self-granted licence; split cap ledgers double the ceilings

- Evidence: `post_custom_offer` (`finance.ts:2279–2327`) accepts caller `offerId/rateCents/units` (any positive safe integers) and `licenceGranted:true` self-issues `custom_work_licence`; the seam entry then feeds `publishedCustomJobOffers` as a neighbour offer (`custom-job-market.ts:242–274`, clientId `neighbour:<key>`) and the record path. Caps: accept path season income summed from `customJobMarket.settled`; record path from `extendedSystems.ancillary` — neither reads the other, and phase caps are likewise separate (accept: per-job; record: cumulative). Combined ceilings reach 2× phase/season caps.
- Fix: Author offers only from neighbour/catalog state (remove rate/units authority from `post_custom_offer`, or clamp to the published neighbour band and require a known neighbour id); issue `custom_work_licence` only from entitlement state, never a caller boolean. Unify cap accounting: both paths read/write one ancillary ledger seam (e.g. `extendedSystems.ancillary` with per-phase/day accumulators updated by `acceptCustomJob` too).
- Positive regression: neighbour-published offer settled via accept then record-path wage work in the same phase → combined payout respects the single phase cap.
- Negative regression: `post_custom_offer` with rate 10^9¢ or `licenceGranted:true` without entitlement → `VALIDATION_ERROR`/clamped-to-band echo, no licence flag written; second path in same phase pays 0 beyond remaining cap.

## F26-06 — Medium — Record-path owner-hour check is conditional; wage rate is caller-set

- Evidence: `record_ancillary_income` checks `ownerHourConflict` only if `ownerHours` supplied OR `offFarmHours>0` OR owner unavailable (finance.ts:2503–2515); a custom call omitting `ownerHours` skips the 12h check that `acceptCustomJob` applies unconditionally. Wage-only branch prices caller `offFarmHours × wageCentsPerHour` (capped cumulatively, so bounded).
- Fix: Always run the conflict check with derived hours (`customJobOwnerHours`-equivalent from units/offFarmHours) on both paths; publish a wage band (catalog) and clamp `wageCentsPerHour` to it with `ignoredArgs` echo.
- Positive regression: 13-hour custom job via record path → `CAPACITY_EXCEEDED`.
- Negative regression: omitted `ownerHours` on an oversized job still → `CAPACITY_EXCEEDED` (no silent pass); wage above band → clamped payout at band ceiling.

## F26-07 — Medium — Standing parity: accept path double-docks neighbours; record path penalizes a phantom key

- Evidence: timely accept credits reputation under `neighbour:<id>` (via `postCustomWorkStanding`) plus contractor +1 via `recordCustomWorkSale(0)`; late accept docks neighbour standing **twice** (`postCustomWorkStanding` then `applyCustomWorkStandingHit`, both `adjustNeighbourStanding(-hit)`) and contractor once. Record-path late docks only `adjustReputation(callerClientId)` — default `custom_work_client` — touching neither contractor reputation nor neighbour standing.
- Fix: Route both paths through one helper (e.g. `postCustomWorkStanding` corrected to write contractor reputation + neighbour standing exactly once, with `applyCustomWorkStandingHit` delegating to it without re-adjusting neighbour standing). In `record_ancillary_income`, resolve clientId from the posted offer's client (not caller input) and call the same helper; remove the `custom_work_client` default.
- Positive regression: late accept (+3 days) → neighbour standing −3 (once), contractor reputation −3 (once), visible in `get_reputation`/`get_community` and next `quote_custom_job` buyerStanding.
- Negative regression: late record-path job for neighbour X → same single −hit on both stores; no `custom_work_client` reputation key created.

## F26-02 — Low — No hand-written schema for quote/accept custom job (fallback admission verified present)

- Evidence: `quote_custom_job`/`accept_custom_job` entries carry no `inputSchema` (`market-channels.ts:1227–1265`); the TS handler-key maps in `input-schema-fallbacks.ts` contain no entries for them (grep: no files). However the generated fallback JSON arrays do admit the handler keys — window-greps `"quote_custom_job":\[…offerId`, `"accept_custom_job":\[…daysLate/"hours"/"completed"` all hit (single-line JSON overflow = match), and `fallbackArgKeysFor` additionally merges `COMMON_TOOL_ARG_KEYS` (`offerId`, `completed`, `daysLate`). Prompt lead "no fallback entry" is therefore **not reproduced** for admission; only the hand-written-schema absence remains.
- Fix: Add hand-written schemas via `schemaWithExtraArgs('quote_custom_job'|'accept_custom_job', 'markets', {...})` mirroring handler reads (and, per F26-04, without admitting `completed`/`daysLate` as authoritative inputs).
- Positive regression: exported schema for both tools lists offerId(+aliases) with string types; omitted offerId on quote lists offers.
- Negative regression: provider call with `completed:'yes'` (string) fails schema validation instead of being silently treated as clean.

## F26-01 — Verified fixed (historical lead, current source)

`customJobFieldEffect` keeps the ordered operation via `FIELD_SERVICE_CONTRACTOR: custom_harvest → combine_harvest` (`custom-job-market.ts:103–107`); the prompt's "replacing it with till" defect no longer reproduces. (The remaining field-match defect is F26-03, a different failure at the lookup step.)

## No Critical findings

Booking idempotency, Night contractor settlement (defer/forfeit/expire with notices), and maintenance execution are source-live; revenue minting via F26-03/05 is bounded by per-path phase/season caps and one-time offer ids, hence High rather than Critical.
