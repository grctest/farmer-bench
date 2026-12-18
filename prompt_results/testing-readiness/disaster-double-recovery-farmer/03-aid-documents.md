# Path 3 - Aid documents, notice and acre cap

**Claim under test:** `evaluateDisasterAid` must require its own notice,
documents and acre cap.

## Design docs read

- `lat.md/information-programs.md#Programs` (lines 29-39): feed/grazing aid uses
  `evaluateDisasterAid` with current-event checks, a 30-day notice,
  known-document and acre-cap validation, shared pools and a 45-day lag;
  provisional disaster programmes from `apply_grant` require filed loss
  documents, an acreage report and active insurance; rejections surface as
  `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `INVALID_APPLICATION`,
  `MISSING_DOCUMENT`, `NO_LOSS_RECORD`, `CONSERVATION_NONCOMPLIANCE` and
  `DISASTER_PREREQUISITE_MISSING`.
- `lat.md/information-programs.md#Insolvency and support` (lines 51-57) is the
  prompt's pointer, but it documents liquidation/discharge, not aid documents.
- `lat.md/information-programs.md#Insurance` (lines 43-49) covers the crop-claim
  document workflow (`report_crop_loss`, 72-hour notice, adjuster hold).

## Source evidence

`src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`
(`disaster-aid.ts:379-548`) checks, in order:

1. day integers 1..365 (`:384-388`), and again for the persisted filing's loss
   day (`:395-397`), with a future loss day refused when a filing exists
   (`:398-400`);
2. `UNLINKED_EVENT` unless `disasterEventActiveOnDay` finds a catalog forage
   event covering the loss day (`:401-409`, `:143-166`);
3. `LATE_NOTICE` from `claimNoticeMet(lossDay, filedDay, 30)` (`:410-419`);
4. `MISSING_DOCUMENT` for unknown ids or missing required ids (`:420-435`);
5. `UNVERIFIED_DOCUMENT` when caller documents differ from the state-backed
   filing (`:438-453`);
6. `INVALID_LOSS` when the caller loss day or acres disagree with the filing,
   or acres exceed farm acreage (`:454-467`);
7. `INVALID_ACRES` for non-positive/over-cap acres (`:468-481`);
8. `NO_FILING` without a state-backed filing (`:482-490`);
9. `RECOVERY_CAP_EXCEEDED` / `FUNDS_EXHAUSTED` (`:491-536`).

The filing is written only by
`src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
(`logistics.ts:2170-2255`): event id, loss day (not future), acres ( <= farm
acreage), and documents from the closed `DISASTER_AID_DOCUMENT_IDS` set are
validated, the event must cover the loss day, and all required documents must be
present. `recordAidFiling` (`disaster-aid.ts:91-130`) keeps one filing per
event/year (bounded to 24).

`src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries`
(`disaster-aid.ts:85-333`) ignores caller documents/loss day/acres once a filing
exists (`:120-153`) and checks `disasterProgramPrerequisites` after an eligible
decision (`:137`, `:235-247`). That helper
(`src/farmbench/tools/registry/disaster-aid.ts:45-70`) requires an acreage
report and `(state.insurance?.policies ?? []).length > 0` - a policy record,
not active coverage. `cropPolicyActiveFor`
(`insurance-engine.ts:36-54`) is the existing active-coverage predicate and is
not used here; `lat.md/information-programs.md:33` says "active insurance".

## Runtime probes

`/tmp/opencode/probe-disaster.ts` (seed 1, synthetic flood event and filing):

| Case | Result |
|---|---|
| eligible baseline | `OK`, payment 120,000c, pool 2,880,000c |
| no filing | `NO_FILING` |
| filing filed day 40 for loss day 1 | `LATE_NOTICE` |
| caller adds an unfiled document | `UNVERIFIED_DOCUMENT` |
| required document omitted | `MISSING_DOCUMENT` |
| acres 0 with an event but no filing | `INVALID_ACRES` |
| hail event id (not a forage event) | `UNLINKED_EVENT` |
| pool 0 | `FUNDS_EXHAUSTED` |
| aid already at cap | `RECOVERY_CAP_EXCEEDED` |
| settled insurance at cap | `RECOVERY_CAP_EXCEEDED` |

`/tmp/opencode/probe-prereq.ts`: with only a `status: 'cancelled'` policy,
`disasterProgramPrerequisites` reports only the acreage-report gap while
`cropPolicyActiveFor` returns `false`; with no policies it reports both.

## Observed state changes

On an eligible claim: `programsState.applications` (+`feed_disaster` or
`grazing_disaster`, + dedupe key), `programsState.funds` (pool and recovery key),
a `receivables`/`gov_payments` ledger pair and a scheduled `grant_payment`.
Rejections change nothing.

## Rejection codes

`NO_FILING` (tool: `NO_LOSS_RECORD`), `LATE_NOTICE` (`DEADLINE_PASSED`),
`MISSING_DOCUMENT`, `FUNDS_EXHAUSTED`, `RECOVERY_CAP_EXCEEDED`
(`CLAIM_DENIED`), `UNLINKED_EVENT`/`UNVERIFIED_DOCUMENT`/`INVALID_ACRES`/
`INVALID_LOSS` (`VALIDATION_ERROR`), and the prerequisite gate
`DISASTER_PREREQUISITE_MISSING`. Dedupe returns `ALREADY_FILED`.

## Score effect

Bounded cash/receivable up to `min(acres x rate, pool, remaining recovery)`.
A document string alone cannot mint a payment: the filing is state-backed and
the claim re-reads it.

## Verdict

**PASS** on the named claim (notice, documents, acre cap and recovery cap are
all enforced), with two gaps: the insurance prerequisite accepts a cancelled
policy (L1) and `eventCoversLossDay` matches only the first event of an event id
in a year (L5). Note that hail is not in `FORAGE_DISASTER_EVENTS`, so the
hail+flood persona must anchor aid to the flood (or another forage event); a
hail aid filing is correctly `UNLINKED_EVENT`.
