# Aid and insurance

**Verdict: GUARDED (with observability/code-quality gaps)** — the documented notice windows, documents, acre caps and receivable lag all fire; rejection codes and deadline visibility are weaker. Several agent-readiness-v2 findings here are now stale.

Design intent: `lat.md/information-programs#Information, programs, and insurance#Programs` documents `evaluateDisasterAid` with current-event checks, 30-day notice, document/acre-cap validation, shared pools and a 45-day receivable lag; `lat.md/information-programs#…#Insurance` documents `report_crop_loss` (72-hour notice, adjuster hold, documents), `cropClaimReadiness` and non-crop claims; `lat.md/error-model#Tool result codes` lists the claim codes.

## What the code does

### Disaster aid

- `evaluateDisasterAid` (`src/farmbench/engine/disaster-aid.ts:78`) checks: event present in `state.events` for the current year and active **over the computed loss-day window** (`:88-102`), event id in `FORAGE_DISASTER_EVENTS` (`:12`), `claimNoticeMet(lossDay, reportedDay, 30)` (`:115`), unknown/missing document ids against `DISASTER_AID_DOCUMENT_IDS` (`:126-140`), acres >0 and ≤ `maxAcres` (`:142-153`), then `acres × rate` capped by the pool (`:155-158`) with `dueDay = reportedDay + 45` (`:173`). Rates/pools: 12,000¢/6,000¢ per acre and 3,000,000¢/1,500,000¢ (`:22-35`).
- `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts:26`) writes a `receivables`/`gov_payments` posting, decrements the shared pool under `feed_disaster`/`grazing_disaster`, and schedules a `grant_payment` 45 days out (`:101-147`). It maps engine codes to tool codes: `LATE_NOTICE → DEADLINE_PASSED`, `MISSING_DOCUMENT → MISSING_DOCUMENT`, everything else (including `UNLINKED_EVENT`, `INVALID_ACRES`, `FUNDS_EXHAUSTED` → `FUNDS_EXHAUSTED` handled) → mostly `VALIDATION_ERROR` (`:87-99`).
- Note for cross-relevance: v2 RF-13 says `evaluateDisasterAid` "requires the event active at the current tick". Current code evaluates activity at the **loss-day** window, so the 30-day window is not literally capped by event duration. This is a current-code correction, not a claim that the two disaster paths are unified — v2's divergent-paths finding still stands (`apply_grant` needs acreage report + insurance but no event; `claim_disaster_aid` needs an event but no insurance/acreage report).

### Crop loss

- `reportCropLossNotice` (`src/farmbench/engine/insurance-engine.ts:551`) now calls `rmaClaimTimeliness` (`:576`) — the 72-hour rule **and** the `dec10CutoffDay: 344` hard cutoff are enforced, returning `timelinessReason`; `cropClaimReadiness` (`:613`) still checks no-claim/late-notice/missing-documents/adjuster-hold. `report_crop_loss` returns `noticeMet`, `timelinessReason`, `adjusterHoldUntilDay`, `readiness`.
- v2 RF-5 ("Dec 10 cutoff is dead / `rmaClaimTimeliness` has no callers") is **stale** against current code.

### Non-crop claims

- `coinsurancePayoutCents` (`src/farmbench/engine/non-crop-insurance.ts:33`) now takes `maxRecoveryCents` and clamps to `min(coinsured, maxRecovery)` (`:48-54`); `claimPayoutCents` (`:116`) passes `min(carriedCents, sumInsuredCents ?? carriedCents)` (`:128-134`).
- v2's NEW Critical RF-17 ("caller `lossCents: 50,000,000` on a 100¢ sum insured pays 50,000,000¢") is **fixed** in current code — see runtime below.

## Runtime evidence (seed 1)

From `probe3-aid-claims-score.ts`:

- `enroll_insurance` → APH 205, price 462¢, premium 51,400¢, deadlines 74/196/227, `dec10CutoffDay: 344`.
- `report_crop_loss {lossDay:120,reportedDay:122}` → `OK`, `noticeMet: true`, `timelinessReason: 'timely'`, `adjusterHoldUntilDay: 129`, `readiness: 'adjuster_hold'`.
- `report_crop_loss {120,130}` → `CLAIM_LATE`, `'late_72_hour_notice'`, `readiness: 'late_notice'`.
- `report_crop_loss {360,362}` → `CLAIM_LATE`, `'after_dec10_hard_cutoff'` — the Dec 10 rule fires.
- Non-crop: `sumInsuredCents: 100, carriedCents: 100`; `claim_non_crop_loss {lossCents: 50,000,000}` → `INVALID_AMOUNT`, no cash posted. The v2 mint is closed.
- Disaster aid with a synthetic active flood event on day 10: timely+docs → `OK`, 120,000¢ (10 acres × 12,000¢), pool 3,000,000 → 2,880,000, `dueDay: 57`, `lagDays: 45`, and a scheduled `grant_payment` for 120,000¢ on day 57. Late notice (41 days) → `DEADLINE_PASSED`; missing docs → `MISSING_DOCUMENT`; `acres: 99999` → `VALIDATION_ERROR` (`INVALID_ACRES`); unlinked `derecho` → `VALIDATION_ERROR` (`UNLINKED_EVENT`). All 30-day/document/acre-cap/lag checks fire.

## Notices / actions / score effects

- Notices/result codes: `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, `CLAIM_LATE`, `DEADLINE_PASSED`, `MISSING_DOCUMENT`, `VALIDATION_ERROR`, `INVALID_AMOUNT`, and (from v2) `DISASTER_PREREQUISITE_MISSING`, `ACREAGE_REPORT_MISSING`, `UNLINKED_EVENT`. Domain rejections are still mapped to `error` rather than `rejected` by `toolStatusForCode` (`src/farmbench/tools/registry-types.ts#toolStatusForCode`) — v2 RF-11 still open.
- Actions: `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `enroll_non_crop_policy`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`.
- Score effects: aid/insurance move cash and schedule receivables, which reach NAV; there is no separate "filed correctly" score. `Observation.deadlines` now includes an `insurance:rma:dec10_cutoff` item with `enablingTool: 'report_crop_loss'` (`observe.ts:811-824`), but the 72-hour window is not a deadline item. Risk levers exist in `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:192-215`) but only 4 opportunities are projected (`observe.ts:30,949-950`) and the first four on seed 1 are non-risk (probe5-levers.ts), so risk tools are still effectively invisible in-observation.

## Classification and agent-readiness-v2 relevance

- **Guarded** for money/window mechanics; **partial** for discovery and result-code legibility.
- Cite: `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md` RF-5, RF-8, RF-11, RF-13; `stage-5-claims.md`. RF-5, RF-8 (risk levers now exist but are crowded out) and RF-17 are stale/partial against current code; RF-11/RF-13 remain relevant.
- `lat.md/information-programs#…#Insurance` now matches the Dec-10 and non-crop-cap behaviour; `lat.md/validity-evidence` and root `README.md` still frame profitability honestly (see [survival.md](survival.md)).
