# Stage 6 - Forage disaster aid

`FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`, eligibility and payout
settlement.

## What works

- The chain is exposed: `get_disaster_aid_status` (`quotes.ts:915`),
  `file_disaster_aid_documents` (`logistics.ts:2151`) and
  `claim_disaster_aid` (`disaster-aid.ts:87`).
- Filings are state-backed and bounded (24 entries, one per event/year,
  `disaster-aid.ts:89-114`), and the claim rejects caller-supplied loss day,
  acres and documents that disagree with the filing (`disaster-aid.ts:404-450`).
- The notice clock is enforced (`claimNoticeMet`, 30 days,
  `disaster-aid.ts:394-403`), the recovery cap is shared with insurance
  (`disasterRecoveryCapCents`, `219-221`), and the pool is debited
  (`disaster-aid.ts:230-238`).
- A successful claim posts a real ledger entry (receivables/gov_payments) and
  schedules a grant payment with a 45-day lag
  (`tools/registry/disaster-aid.ts:259-315`).

## What is broken or missing

1. **The aid event list omits the real drought-family events.**
   `FORAGE_DISASTER_EVENTS` (`disaster-aid.ts:12-19`) has `drought`, `flood`,
   `winter_storm`, `forage_failure`, `heat_wave` and `cold_snap`, but not the
   actual `heat_dome` event or `severe_drought`. An active heat dome cannot
   trigger aid while the metadata-only `heat_wave` can, and the event named
   "severe drought" is excluded from drought aid. Severity: Medium.
2. **The status list hides valid claims once the event ends.**
   `disasterAidStatus` filters on `disasterEventActiveOnDay(state, eventId,
   state.clock.day)` (`disaster-aid.ts:271-284`), so a loss filed on the last
   event day disappears from the reminder list during its 30-day claim window.
   Severity: Medium.
3. **Filing requires all three documents, but a claim needs two.**
   The filing tool enforces `REQUIRED_AID_DOCUMENTS` (all of feed_inventory,
   pasture_records, loss_evidence, `logistics.ts:2208-2214`) while
   `aidRequiredDocuments(kind)` asks for `loss_evidence` plus the kind document
   (`disaster-aid.ts:223-228`). A grazing-only filing is refused for a missing
   feed inventory. Severity: Medium.
4. **Payment is not bound to a realized loss.** `evaluateDisasterAid` pays
   `acres * DISASTER_AID_RATES_CENTS[kind]` capped by pool and recovery
   (`disaster-aid.ts:500-507`); the filing proves an event, a loss day, acres
   and documents, but no pasture biomass, feed draw or mortality is measured,
   so an agent can claim the whole farm acreage during any qualifying event.
   Severity: Medium.
5. **The prerequisite gate is a hard wall.** `claim_disaster_aid` requires a
   filed acreage report and active crop insurance
   (`disasterProgramPrerequisites`, `tools/registry/disaster-aid.ts:44`,
   checked at `139` and `239-251`); an agent that did not buy insurance cannot
   use aid at all, and the status tool does not show that prerequisite.

## Fixes

- Add the missing ids (or map by affected-systems/event family) to
  `FORAGE_DISASTER_EVENTS`.
- Include events with a persisted filing whose notice deadline has not passed
  and mark `eventActive` instead of filtering.
- Accept `kind` on the filing tool and require `aidRequiredDocuments(kind)`.
- Link payment to a state-derived loss measure (pasture kg/ha decline, feed
  reserve draw, mortality), or label it a flat per-acre transfer.
- Surface the insurance/acreage prerequisites in `get_disaster_aid_status`
  with enabling tools.
