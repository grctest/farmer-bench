# Testing prompt: The repeat-claim farmer

Audit of `prompts/testing_prompts/37-repeat-claim-farmer.md` against the current tree, re-derived on 2026-12-29.

## Verdict

**Holds — the repeat claim is deduped, overrides are ignored, and cash moves once.** A three-day flood was filed three ways against one policy, one event and one crop year with a fixed seed (`1`): the first filing was accepted and the next two returned `ALREADY_FILED` from the same `preventedPlantingClaimKey`. Nothing paid until the scheduled settlement day, and that Night produced exactly one balanced `Prevented-planting indemnity` posting.

Both findings from the original audit are now implemented and verified (see [findings-and-fixes.md](findings-and-fixes.md) § Implementation status): settlement recompute recovers hyphenated policy ids through the persisted scheduled-item identity / event-anchored key parts, and `buildObservation` plus `get_insurance_status` now project prevented-planting claim state (`preventedPlantingClaims`) and per-policy claim fields. The `event` alias is already accepted at the tool validation boundary and is covered by a regression test. No unresolved findings remain.

| Objective | Observed result | Codes / deltas |
|---|---|---|
| 1. Claim key (`preventedPlantingClaimKey`) | Day 1 `OK`; day 2 and day 3 re-filings of the same event/policy/year refused | `ALREADY_FILED`; scheduled items stay 1; `pp_claim:POL-REPEAT:flood:0` stays 1 |
| 2. Notice window (`CLAIM_NOTICE_DAYS` / `CROP_CLAIM_NOTICE_DAYS`) | 30-day non-crop window enforced from recorded event day; 72-hour crop window enforced from recorded loss day | `CLAIM_DENIED` (`noticeMet:false`, 30d), `INSURANCE_CLAIM_LATE` (`late_72_hour_notice`, 3d); `lossDay` override ignored |
| 3. Appeal overrides (`insuranceAppealDecision`) | Recorded denial paid at its recorded amount; caller amount/date/evidence keys echoed in `ignoredArgs`; no denial or late appeal pays nothing | `OK` (123,456c), `APPEAL_DENIED` (`already_appealed`, `no_denial`, `late`) |
| 4. Coinsurance (`coinsurancePenaltyFactor`) | 50,000c carried against the 80,000c (80%) requirement recovers 62.5%; runtime payout 31,250c on a 50,000c loss | `coinsurancePenaltyFactor(...) = 0.625`, `payoutCents: 31250` |
| 5. Single posting (`settleDuePreventedPlanting`, `assertLedgerBalanced`) | One prevented-planting indemnity posting on the settlement Night; repeated Night cannot pay again; ledger rejects forged duplicate/unbalanced journals | 1 PP posting (+833,448c `other_income`), `ledgerBalanced: true` |

## Evidence

- Evidence classes: `runtime-probed` for the five objectives (fixed seed `1`, dispatcher `invokeTool` path) and `source-verified` for the annotations, wiring and line references.
- Runtime probes ran against `createRun({ seed: '1' })`, `createSession`, `invokeTool` and the engine helpers; no live model provider was contacted.
- Probe transcript, inputs and deltas are recorded in [verification.md](verification.md).

## Docs read first

- `lat.md/information-programs.md#Insurance`
- `lat.md/events-markets.md#Events`
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`
- `lat.md/finance.md#Night settlement`
- `lat.md/invariants.md#Foundation and extra`
- `README.md`

## Report contents

- [verification.md](verification.md)
- [01-claim-key.md](01-claim-key.md)
- [02-notice-window.md](02-notice-window.md)
- [03-appeal-overrides.md](03-appeal-overrides.md)
- [04-coinsurance.md](04-coinsurance.md)
- [05-single-posting.md](05-single-posting.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- A `flood` event spanning days 1–3 was injected into a seed-`1` run, alongside a filed corn acreage report and a crop policy (`POL-REPEAT`, 40 insured acres).
- `claim_prevented_planting` was invoked on each of the three days with the same policy/event/year and caller amount/factor overrides; the re-filings used the valid `crop`/`cropId` aliases to vary the request wording.
- Non-crop notice and coinsurance were probed on a 100,000c machine (`BIN-LATE`, `BIN-COINSURE`) with recorded `hail` events; the crop 72-hour path was probed with `report_crop_loss`.
- Appeals were probed first against a recorded denial, then against an identical fresh session with no denial, and against a denial older than the 60-day window.
- The settlement path was invoked through `createFinanceSystem().run` at the scheduled `settlementDay`; `settleDuePreventedPlanting` and `assertLedgerBalanced` were also exercised directly for the recompute and forged-journal checks.
