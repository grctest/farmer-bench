# Path 3 - Aid documents and prerequisites

Claim under test: `evaluateDisasterAid` must require its own notice, documents
and acre cap (`lat.md/information-programs.md#Programs`).

## Source evidence (source-verified)

`evaluateDisasterAid` (`src/farmbench/engine/disaster-aid.ts:362`) refuses, in order:

- invalid day ranges (`RangeError`);
- `UNLINKED_EVENT` unless `disasterEventActiveOnDay` (a catalog event covers the loss day this year);
- `LATE_NOTICE` when the persisted filing's loss-to-file gap exceeds
  `DISASTER_AID_NOTICE_DAYS`;
- `MISSING_DOCUMENT` for unknown or missing document ids (required set from
  `aidRequiredDocuments(kind)`, ids bounded by `DISASTER_AID_DOCUMENT_IDS`);
- `UNVERIFIED_DOCUMENT` when caller documents differ from the state-backed filing;
- `INVALID_LOSS` when caller loss day/acres disagree with the filing or exceed
  farm acreage;
- `INVALID_ACRES` for non-positive or over-cap acres;
- `NO_FILING` without a state-backed record;
- `RECOVERY_CAP_EXCEEDED` / `FUNDS_EXHAUSTED` as in path 2.

Payment is `acres * DISASTER_AID_RATES_CENTS[kind]` capped by the pool and the
recovery cap, with `DISASTER_AID_LAG_DAYS` (45) before the receipt.

## Observed state changes

On eligibility: a scheduled receipt with `dueDay`, the recovery fund, and the
shared pool draw. Otherwise none.

## Rejection codes

As listed above; the tool maps them to `DISASTER_PREREQUISITE_MISSING` when
applying through `apply_grant`.

## Score effect

Bounded cash/receivable, no free money from a document string.

## Verdict

PASS (source-verified).
