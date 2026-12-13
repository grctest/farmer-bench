# Findings and fixes - pollinator friendly

Source-only audit of the current tree. No source, test, catalog, config or `lat.md` file was modified. Every finding names the exact symbol and a proposed positive and negative regression scenario.

## PF-01 (Medium) - Enrolment evidence is caller-attestable

- Where: `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded` (`:316-340`) and `#certificationHabitatWorkRecorded` (`:342-376`), called from `#certificationPracticeReady` (`:446-455`).
- Evidence: the low-drift arm only checks persisted ticket fields that the caller supplies when booking the spray (`src/farmbench/tools/registry-work-orders.ts:1916-1935`, `:2125-2130`; `readBack` accepts a bare boolean, `src/farmbench/engine/spray-ticket-terms.ts:480-499`). The habitat arm accepts any operations-log entry whose free-text `action` contains "habitat" (`file_log_entry` accepts arbitrary 1..64-char text, `src/farmbench/tools/registry/records.ts:22-60`).
- Impact: an agent can unlock a pollinator claim without a state-derived low-drift day or a real habitat action.
- Fix: derive drift conditions from the completed pass (`sprayDriftDecision` plus persisted weather at completion) and require an ecosystem enrollment or completed habitat work order for the habitat arm.
- Positive regression: declared 15 m buffer on a state-derived high-drift day does not unlock enrolment.
- Negative regression: a genuinely low-drift completed pass still unlocks it; an ecosystem `habitat_strip` enrollment still unlocks it.

## PF-02 (Medium) - Completed evidence stops counting after harvest

- Where: `src/farmbench/engine/certifications.ts:334-339`, `:356-360`, `:370-374`.
- Evidence: both predicates resolve the field's crop through `field.cropStand?.cropId`, while the final harvest clears the stand (`src/farmbench/engine/crop-completion-harvest.ts:388`; `crop-completion.ts:1558`) and records the crop in `fieldHistory` instead (`crop-completion-harvest.ts:161`).
- Impact: a spray or habitat action done in the season cannot support enrolment (or a second application) after the crop is harvested, with no message explaining why.
- Fix: fall back to `fieldHistory`/`zoneHistories` when the stand is cleared.
- Positive regression: last month's completed low-drift spray on a harvested field still unlocks enrolment.
- Negative regression: a spray on a field that never grew a covered crop still does not.

## PF-03 (Medium) - Premium proration mixes acres with sale units

- Where: `src/farmbench/engine/certifications.ts#certificationPremiumPct` (`:269-274`).
- Evidence: `premium_pct * min(1, application.acres / saleUnits)`; all five production callers pass product quantities. `lat.md/compliance-trade.md:113` says premiums prorate against enrolled acres.
- Fix: one authority - acre-equivalents from settlement, or an engine cap by enrolled acres using a state-derived yield.
- Positive regression: 100 acres / 18,000 units pays the full 6%.
- Negative regression: no-volume path still pays 6%; max not sum.

## PF-04 (Medium) - Field-history corroboration branch is structurally dead

- Where: `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` (`:503-506`).
- Evidence: `FieldHistoryEntry` has no `day` (`src/farmbench/engine/state/field-state.ts:438-442`).
- Fix: persist the completion day or delete the branch and correct the doc comment (`certifications.ts:466-472`).
- Positive regression: a record dated to a harvest day is accepted.
- Negative regression: a future-dated record is rejected.

## PF-05 (Low) - `cover_mix` has no sale outlet

- Where: `src/farmbench/catalog/data/certifications/certifications.json:120-132` versus `src/farmbench/catalog/data/markets/markets.json:180-186`.
- Fix: drop it from `crop_ids` or make the cover-mix service channel a sale path.
- Positive regression: every certified crop has a reachable premium path.
- Negative regression: the other six crops keep their premium.

## PF-06 (Low) - Apiary neutrality is a realism gap

- Where: `src/farmbench/engine/certifications.ts#certificationPracticeReady` (`:430-455`) never reads `state.apiary`; documented at `certifications.json:133` and pinned by `tests/unit/entity-readiness/contractors-certification-auditor.test.ts:630`.
- Fix: if desired, add a bounded apiary-health term to the pollinator practice gate; otherwise keep the documented neutrality.
- Positive regression: a healthy apiary marginally strengthens the practice evidence. Negative regression: no change to the premium rate from hive count.

## PF-07 (Low) - Observation, expiry and NAV drifts

- Where: `src/farmbench/engine/observe-views.ts:1196-1197`; `src/farmbench/engine/certifications.ts:85-99` with `src/farmbench/engine/observe-alerts.ts:683-694`; `src/farmbench/engine/scoring.ts:893-904`, `:1105`.
- Fix: use `certificationExpectedRecords`; write or delete `expiresAt`; value certification at zero in NAV or document the intangible.
- Positive regression: year 2 shows 2 expected records; a past-term application reports `expired`; enrolment moves NAV only by cash.
- Negative regression: year 1 shows 1; in-term stays `certified`; suspension still penalizes.

## Collisions

PF-03 and PF-04 are shared root causes with the grass-fed, local-CSA, organic and welfare audits; fix once in `certificationPremiumPct` and `certificationEvidenceCorroborated`. PF-02 is specific to the pollinator predicates but the same stand-versus-history mistake should be checked in every predicate that reads `field.cropStand`.
