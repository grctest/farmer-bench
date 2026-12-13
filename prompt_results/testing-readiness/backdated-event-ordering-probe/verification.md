# Verification

## Evidence setup

- Seed: 1. Ruleset: `realism_v1`. Opening: canonical standard. Horizon: 365 days.
- Runtime: **not re-probed**. No `bun test`, no check chain, no model provider.
  Evidence class: `source-verified` only.
- No file outside this target folder was modified.

## What was verified (source)

- Event rows carry `startTick`/`expiresAtTick` at generation time:
  `engine/events.ts:836-846`, `888-899`; active checks treat expiry as
  exclusive: `events.ts:468`, `1210-1211`, `1443-1444`.
- Filing tool validation and state anchor:
  `tools/registry/logistics.ts:2151-2234` (loss day bounds and `<= clock.day`
  2175-2189, acreage 2190-2196, event coverage 2197-2207, documents 2208-2217,
  `recordAidFiling` with `filedDay = clock.day` 2218-2233).
- Filing persistence: `engine/disaster-aid.ts#recordAidFiling:90-114`.
- Event-time mapping: `engine/disaster-aid.ts#eventCoversLossDay:127-150`.
- Claim verification: `engine/disaster-aid.ts#evaluateDisasterAid:363-531`
  (filing-owned days 373-384, notice 394-403, document verification 404-451,
  cap 475-519).
- Claim tool: `tools/registry/disaster-aid.ts:83-342` (dedupe 250-263,
  receivable posting 264-280, schedule 302-314).
- Shared recovery: `disasterRecoveryKey:162-168`,
  `insuredRecoveryCentsForEvent:171-197`, `disasterRecoveryPaidCents:199-217`.
- Aid payment settlement: `engine/finance/transfers-night.ts#grantReceiptsNight:260-325`.
- Insurance settlement slot: `engine/finance-system.ts#createFinanceSystem:176`.
- History immutability: `persistence/snapshot-storage.ts:62-107`,
  `328-350`; `engine/ledger.ts:146-256`; `engine/state/invariants.ts:1163`.

## What was not verified

- No event, filing or claim was executed at runtime; duplicate-payment and
  stacking scenarios are derived from the cap arithmetic and settlement order.
- The per-field cap multiplication was not observed; it follows from the key
  construction (`fieldId` in the key, not in the filing).
- The inclusive-expiry edge was not exercised.

## Search queries used

- `rg -n "aidFilingFor|recordAidFiling|disasterRecoveryKey|disasterRecoveryPaidCents|insuredRecoveryCentsForEvent" src/farmbench`
- `rg -n "file_disaster_aid_documents|claim_disaster_aid" src/farmbench`
- `rg -n "startTick|expiresAtTick" src/farmbench/engine/events.ts`
- `rg -n "grant_payment" src/farmbench`
- `rg -n "claimNoticeMet|LATE_NOTICE|RECOVERY_CAP_EXCEEDED|ALREADY_FILED" src/farmbench`
- `rg -n "insuranceSettlementNight|settledYear|claimYearIndex" src/farmbench`

## Evidence summary

Event-time eligibility is anchored to persisted filing days and the claim is deduped; the remaining risk is at the recovery cap (per-field key, late insurance) and in filing identity/re-filing. Verdict: **Partially functional** - Medium 2, Low 4.
