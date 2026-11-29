# Findings and fixes — Non-crop-asset-insurance farmer

Re-derived from current source at commit `b170effb` (2026-11-28). No earlier v6 folder existed for this persona; there are no prior finding IDs to re-status. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| INS-01 | High | 4 | The claim handler reads `lossDay` from the caller (`:990`) and feeds it to `claimNoticeMet(lossDay, currentDay)` (`:1088`), while `reportedDay` is forced to `currentDay` (`:1045`). `resolveNonCropLoss` derives the real loss from an incident/event/asset that may be far older, but the notice clock never uses that evidence day, so a late claim passes by naming `lossDay = currentDay`. | src/farmbench/tools/registry/insurance.ts:990, :1045, :1088; src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet:103, #resolveNonCropLoss:608 | source-verified | Have `resolveNonCropLoss` return the evidence day (incident `openedYearIndex*365+openedDay`, event `startTick`, or asset purchase day) and pass that day to `claimNoticeMet`; list caller `lossDay` in `ignoredArgs`. | Open an incident, wait 45 days, file a claim without `lossDay`; assert `CLAIM_DENIED` with notice-window reason and no ledger posting. | Replay the same claim with `lossDay` equal to the current day; assert the same denial (caller value ignored), not a paid indemnity. |
| INS-02 | High | 2 | `underwriterInspection` (non-crop-insurance.ts:264-286) returns `premiumUpliftPct`, `exclusions` and `renewalOffered` but has no caller in `src/`; its only references are two public re-exports and a unit test. Upkeep debt and missing records therefore never change non-crop coverage or premium, and no inspection enabling tool is published. | src/farmbench/engine/non-crop-insurance.ts#underwriterInspection:264; src/farmbench/public/engine.ts:873; src/farmbench/public/engine-production.ts:28 | source-verified | Wire `underwriterInspection` into policy purchase/renewal: compute upkeep debt from state and records-missing from the compliance/records seam, apply `premiumUpliftPct` via `renewalPremiumCents`, enforce `exclusions`, and expose an `inspect_policy` enabling tool when `renewalOffered === false`. | Purchase/renew with high upkeep debt and missing records; assert uplifted premium, `NEGLIGENT_MAINTENANCE`/`RECORDS_INADEQUATE` exclusions and the enabling tool in status. | Purchase/renew with clean records and zero upkeep debt; assert uplift 0, no exclusions, renewal offered, and byte-identical premium to today's neutral path. |

## Re-statused claims

- No prior v6 deliverables existed for this persona; no claim removed as resolved. `coinsurancePayoutCents`, `claimNoticeMet`, `nonCropLapsedYear` and the claim/ledger code were re-opened directly.

## Now-fixed items

- None established in this run.
