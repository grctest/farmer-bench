# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree. Evidence classes: `source-verified` (symbol/line resolution) and `runtime-probed` (fixed seed `1`, dispatcher path, no model provider).

## Source symbol anchors

| Anchor | File | Line |
|---|---|---:|
| `preventedPlantingClaimKey` | `src/farmbench/engine/insurance-engine.ts` | 583 |
| `insuranceAppealDecision` | `src/farmbench/engine/insurance-engine.ts` | 861 |
| `cropClaimReadiness` | `src/farmbench/engine/insurance-engine.ts` | 1211 |
| `settleDuePreventedPlanting` | `src/farmbench/engine/insurance-engine.ts` | 682 |
| `preventedPlantingDedupeKey` / `preventedPlantingPaidKey` | `src/farmbench/engine/insurance-engine.ts` | 547 / 569 |
| `coinsurancePenaltyFactor` | `src/farmbench/engine/non-crop-insurance.ts` | 65 |
| `CLAIM_NOTICE_DAYS` | `src/farmbench/engine/non-crop-insurance.ts` | 98 |
| `claimNoticeMet` | `src/farmbench/engine/non-crop-insurance.ts` | 101 |
| `claimPayoutCents` | `src/farmbench/engine/non-crop-insurance.ts` | 118 |
| `assertLedgerBalanced` | `src/farmbench/engine/ledger.ts` | 438 |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts` | 150 |
| `buildObservation` | `src/farmbench/engine/observe.ts` | 5509 |

Tool entry points followed: `claim_prevented_planting` (`src/farmbench/tools/registry/insurance.ts:840`), `appeal_insurance_denial` (`...:1157`), `report_crop_loss` (`...:555`), `claim_non_crop_loss` (`...:1696`), `enroll_insurance` (`...:217`), `get_insurance_status` (`src/farmbench/tools/registry/observe.ts:1263`). Year-end settlement call to `cropClaimReadiness`: `src/farmbench/engine/finance/insurance-night.ts:395`. Prevented-planting settlement is called from `src/farmbench/engine/finance/lending-night.ts:160`.

## lat.md anchors resolved

- `lat.md/information-programs.md#Insurance` — claim workflow, 72-hour notice, prevented planting, appeal, state-bound tool surface.
- `lat.md/events-markets.md#Events` — event window (`startTick` / `expiresAtTick`) and staging.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — `preventedPlantingClaimKey` dedupe note and `coinsurancePenaltyFactor` 62.5% example.
- `lat.md/finance.md#Night settlement` — ordered Night composer that runs the postings.
- `lat.md/invariants.md#Foundation and extra` — ledger/receivable invariant hub.

## Runtime probe method

Fixed seed: `createRun({ seed: '1' })`, `createSession`, `invokeTool` from `src/farmbench/runner/dispatcher.ts`. The probe injected a recorded `flood` event (days 1–3, `startTick: 0`, `expiresAtTick: 11`) and a filed corn acreage report on a 40-acre policy (`POL-REPEAT`, 0.8 coverage). All values are engine-derived; only the event and acreage fixtures were attached directly to state.

### Probe 1 — claim key

| Day | Request | Result |
|---:|---|---|
| 1 | `claim_prevented_planting { policyId:'POL-REPEAT', eventId:'flood', acres:20, guaranteeCentsPerAcre:99999999, factor:1 }` | `OK`; `claimKey: pp_claim:POL-REPEAT:flood:0`; `indemnityCents: 833448`; `ignoredArgs: ['guaranteeCentsPerAcre','factor']`; scheduled items `1` |
| 2 | same claim with `cropId:'corn'` | `ALREADY_FILED`; `itemId: PP-POL-REPEAT-flood-0-2`; `claimKey` unchanged; scheduled items `1` |
| 3 | same claim with `crop:'corn'` | `ALREADY_FILED`; `itemId: PP-POL-REPEAT-flood-0-3`; `claimKey` unchanged; scheduled items `1` |

`state.programsState.funds['pp_claim:POL-REPEAT:flood:0']` stayed `1` after all three attempts. `eventActive` was `true` on each day.

### Probe 2 — notice windows

- `claimNoticeMet(1, 31, 30)` → `true`; `claimNoticeMet(1, 32, 30)` → `false`; `claimNoticeMet(5, 4)` throws `claim cannot be reported before the loss`; `claimNoticeMet(1, 1, 30, true)` → `false`.
- Non-crop: `BIN-LATE` (100,000c machine; policy sum insured 50,000c) with a `hail` event started on day 1 and claim filed on day 40, caller `lossDay:40`:
  - time returned `CLAIM_DENIED`, `noticeMet:false`, `lossDay:1`, `lossDaySource:'event'`, `noticeDays:30`, `callerLossDay:40`, `ignoredArgs:['lossDay','reportedDay']`, `policyActive:true`, `lossCents:50000`.
- Crop: `report_crop_loss { policyId:'POL-REPEAT', lossDay:1 }` on day 30 with documents present:
  - returned `INSURANCE_CLAIM_LATE`, `noticeMet:false`, `noticeDays:3`, `timelinessReason:'late_72_hour_notice'`, `ready:false`, `readiness:'late_notice'`.

### Probe 3 — appeal overrides

- A recorded `INSURANCE_CLAIM_DENIED` notice (`deniedCents:123456`, `day:20`) was added to the policy year; `appeal_insurance_denial` was called with `deniedCents:99999999`, `denied:true`, `lossDay:1`, `appealDay:1`, `evidenceComplete:true`:
  - `OK`; `paidCents:123456`, `deniedCents:123456`, `reason:'accepted'`, `deadlineDay:80`, `windowBasis:'denial_day'`; `ignoredArgs:['deniedCents','denied','lossDay','appealDay','evidenceComplete']`; `other_income` delta `+123456`.
- Repeat appeal → `APPEAL_DENIED` (`already_appealed`), no second payout.
- Fresh session with no recorded denial → `APPEAL_DENIED` (`no_denial`), no cash movement.
- Denial on day 10, appeal on day 100 → `APPEAL_DENIED` (`late`), `overturned:false`, `paidCents:0`.

### Probe 4 — coinsurance

- `coinsurancePenaltyFactor(50000, 100000)` → `0.625` (50,000 / (100,000 × 0.8)).
- `coinsurancePayoutCents(100000, 50000, 80000, 50000)` → `50000`.
- Non-crop claim `BIN-COINSURE` on the 100,000c machine, policy sum insured/carried 50,000c, event loss `50000`:
  - `OK`; `documentedLossCents:50000`, `payoutCents:31250` (= 50,000 × 0.625), `noticeMet:true`.

### Probe 5 — single posting / ledger

- Settlement ran through `createFinanceSystem().run` on day 93 Night (the filing's `settlementDay`), seed `1`:
  - exactly one posting `POST-000005` with memo `Prevented-planting indemnity: corn`, debit `cash 833448` / credit `other_income 833448`;
  - `other_income` delta `+833448`; `cash` delta `+824855` after unrelated Night postings (3,000c labour fine, 4,000c labour fine, 1,593c upkeep reserve);
  - one `PREVENTED_PLANTING_PAID` notice; scheduled PP items `0`; `assertLedgerBalanced(ledger)` passed.
- Re-running the same Night produced no additional PP posting (PP posting count remained `1`); only a normal recurring upkeep entry was added.
- Direct ledger checks:
  - `postLedgerEntry` with unbalanced entries throws `ledger posting is not balanced: debits 100 != credits 90`;
  - `assertLedgerBalanced` on a forged unbalanced account row throws `ledger does not balance: debits 101 != credits 100`;
  - a second `postLedgerEntry` with an existing `onceKey` is a no-op (posting count stays `1`), and `assertLedgerBalanced` on a journal with a duplicated `onceKey` throws `duplicate ledger once key TEST-ONCE-1`.
- Settlement recompute check: a crafted scheduled item whose `amountCents` was lowered to `1` paid `833448` for policy `POL1` but paid `1` for policy `POL-1` (see findings).

## Summary

- Runtime probes: 5 objectives exercised; 0 repeated-cash paths found.
- Rejection codes observed: `ALREADY_FILED`, `CLAIM_DENIED`, `INSURANCE_CLAIM_LATE`, `APPEAL_DENIED` (`already_appealed`, `no_denial`, `late`).
- Source anchors: 12 checked, all present; no missing cited file or symbol.
- Linear review: `git status` confirmed no `src/`, tests, catalogs, config or `lat.md/` changes were made by this audit.

## Implementation verification (2026-12-31)

Re-ran the narrowest checks after implementing the three findings.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/enh-prevented-planting.test.ts` | **pass** — 10 pass, 0 fail, 48 expect() calls. New cases: `recomputes a tampered scheduled indemnity for hyphenated policy ids`, `observation exposes the filed prevented-planting claim`, `accepts the event alias at the tool boundary`. |
| `bunx biome check src/farmbench/engine/insurance-engine.ts src/farmbench/engine/observe.ts src/farmbench/engine/state/record-state.ts src/farmbench/tools/registry/insurance.ts src/farmbench/tools/registry/observe.ts tests/unit/engine/enh-prevented-planting.test.ts` | **pass** — no errors; one pre-existing `noShadow` warning in the test file. |

Focused dispatcher-boundary probe:

- `validateToolArgs('claim_prevented_planting', { policyId:'X', event:'flood', acres:1 })` → `{ ok: true, ignoredArgs: [], unsupportedArgs: [] }`.
- `validateToolArgs('claim_non_crop_loss', { policyId:'X', event:'hail' })` → `{ ok: true, ignoredArgs: [], unsupportedArgs: [] }`.

No full test suite, type sweep, build, or golden/reference regeneration was run (per task guardrails). Observation golden/reference snapshots that embed the full observation payload may become stale when an `insurance` slice is present; see `findings-and-fixes.md` § Implementation status.
