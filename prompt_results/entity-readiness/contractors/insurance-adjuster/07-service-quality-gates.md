# 07 — Service quality and gates

Verdict: **Partially functional**. The engine's appeal gate reproduces all four outcomes (`not_denied`, `late`, `insufficient_evidence`, `accepted`) and the prevented-planting gate accepts the seven catalogue event ids only while an eligible event is active and the crop is unplanted/unharvested. But through the tool surface only the `accepted`/`late` branches are reachable in a real run, and the appeal itself is unreachable after the year roll. Evidence does not change an outcome because a claim cannot be filed without the documents the appeal re-checks.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Four appeal outcomes in engine | `insuranceAppealDecision` (`insurance-engine.ts:861-912`) | returns `not_denied`, `late`, `insufficient_evidence`, `accepted` | source-verified |
| `not_denied` branch | `if (!input.denied)` | requires `deniedCents <= 0` | source-verified |
| Real denial always > 0 | `insuranceSettlementNight` returns early when `indemnity <= 0` (`insurance-night.ts:360-372`) | `deniedCents` always > 0 for a recorded denial | source-verified |
| Evidence changes outcome | handler passes `evidenceComplete: claimDocumentsFiledForCrop(...)` (`registry/insurance.ts:1235-1240`) | same predicate required to file the claim → always true for a real claim | source-verified |
| `insufficient_evidence` reachable via state | requires a denial whose documents are absent | not reachable in a real run (M-4) | source-verified |
| `late` branch | `appealDay > lossDay(denialDay)+60` | reachable only if the appeal is callable (see H-1) | source-verified |
| `accepted` branch | `denied && in-window && evidenceComplete` | pays `deniedCents` via `postLedgerEntry` | source-verified |
| Appeal tool ignores overrides | `ignoredArgs` (`registry/insurance.ts:1248-1257`) | `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`, `windowDays` echoed | source-verified |
| Appeal idempotent | `insuranceAppealAlreadyGranted` (`insurance-engine.ts:1052`) | `already_appealed` | source-verified |
| Prevented-planting event ids | `PREVENTED_PLANTING_EVENT_IDS` (`insurance-engine.ts:99`) | flood, drought, frost, hail, cold_snap, winter_storm, heat_wave | source-verified |
| Event eligibility gate | `claim_prevented_planting` (`registry/insurance.ts:860-880`) | event in `state.events`, current year, `startTick ≤ ticks ≤ expiresAtTick` | source-verified |
| Event start ≤ final planting | same (`:888-905`) | `DEADLINE_PASSED` | source-verified |
| Dec-10 cutoff | same (`:906-917`) | `DEADLINE_PASSED` | source-verified |
| Policy in force at event start | same (`:918-932`) | `PRECONDITION_FAILED` | source-verified |
| Crop must be unplanted/unharvested | `preventedPlantingAcresBlock` (`insurance-engine.ts:656-678`) | `INVALID_ACRES` | source-verified |
| Filed acreage report required | same (`:936-950`) | `ACREAGE_REPORT_MISSING` | source-verified |
| Acres bounded | same (`:952-990`) | `INVALID_ACRES` | source-verified |
| Claim identity deduped | `claimKey` + scheduled id (`:1000-1010`) | `ALREADY_FILED` | source-verified |
| Settlement drops planted/harvested acreage | `settleDuePreventedPlanting` (`insurance-engine.ts:682`) | `PREVENTED_PLANTING_ACRES_PLANTED`/`_HARVESTED` notices | source-verified |
| Active event catalogue | `src/farmbench/catalog/data/events/events.json` | all 7 ids present | source-verified |

## Trace

- **Tool/action & schema.** `appeal_insurance_denial` (M/A/E), `claim_prevented_planting` (M/A/E). Schema admits `claimId`, `eventId`, `acres`, `policyId`.
- **Registration/availability.** Always exposed; no state predicate.
- **Handler → engine.** `insuranceAppealDecision` (pure) and `preventedPlantingCentsForCrop` (pure); the tool resolves the denial/event from state.
- **Scheduler/Night.** `settleDuePreventedPlanting` settles due items in `settlementSweepsNight` (`lending-night.ts:160`) and re-checks acreage/planting at settlement.
- **Observation/alert.** `PREVENTED_PLANTING_DUPLICATE`, `PREVENTED_PLANTING_PAID`, `PREVENTED_PLANTING_ACRES_PLANTED`, `PREVENTED_PLANTING_ACRES_OVER_FARM`, `PREVENTED_PLANTING_CLAIM_MISSING` notices; `INSURANCE_APPEAL_GRANTED` notice.
- **Ledger/NAV.** Appeal pays immediately (`cash` debit / `other_income` credit); PP pays in the Night sweep.
- **Invariants.** `assertInsuranceState` does not validate PP scheduled rows beyond scheduled-item bounds.

## Notes and gaps

- **H-1** again: the appeal gate is correct math in a unit test but **the tool path cannot reach a denial** in a real run because denials appear at day 365 Night and the year then rolls.
- **M-4 (Medium):** `not_denied` and `insufficient_evidence` are unreachable from state the engine can produce. A denial is only recorded when `indemnity > 0`; and `claimDocumentsFiledForCrop` must already be true to file the claim in the first place.
- The PP settlement re-derivation reads the policy id from the dedupe key with a `-` split (M-3), so for hyphenated policy ids it trusts the filing-time amount.
- The event gate checks `event.yearIndex === current` and start/expiry ticks, so an expired or future event is rejected with `UNLINKED_EVENT`, which is the correct fail-closed response.
