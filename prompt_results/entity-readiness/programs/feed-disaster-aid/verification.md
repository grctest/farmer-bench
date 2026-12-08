# Verification - `feed_disaster`

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365
days. No dispatcher probe, no test run, no provider.

## Commands / queries used

`rg` is unavailable here; the built-in content-search tool and direct reads were used.
Patterns: `evaluateDisasterAid|recordAidFiling|claim_disaster_aid|file_disaster_aid_documents|get_disaster_aid_status`,
`grantReceiptsNight|grant_payment`, `programStackingAllowed|programStackingConflict`,
`DISASTER_AID_RATES_CENTS|DISASTER_AID_POOLS_CENTS`.

Reads: `src/farmbench/engine/disaster-aid.ts` (full),
`src/farmbench/tools/registry/disaster-aid.ts` (full),
`src/farmbench/tools/registry/quotes.ts:885-926`,
`src/farmbench/tools/registry/logistics.ts:2109-2191`,
`src/farmbench/tools/registry/programs.ts:40-163,260-560`,
`src/farmbench/engine/finance/transfers-night.ts:215-290`,
`src/farmbench/engine/non-crop-insurance.ts:103-117`.

## Verified

- Event linkage, 30-day notice, document ids, acre cap and pool cap are on the claim
  path (`disaster-aid.ts:355-511`).
- `apply_grant` explicitly refuses feed/grazing aid (`programs.ts:299-315`) - FD-01 from
  the prior audit is resolved in current source.
- Dedupe via `disasterAidDedupeKey` returns `ALREADY_FILED` (`disaster-aid.ts:235-248`).
- Night settlement pays the scheduled grant once (`transfers-night.ts:224-287`).

## Not verified

- Whether a fixed-seed run produces an eligible event within 365 days (runtime not
  re-probed).
- Whether the generated provider schema admits every claim argument (full check chain
  not run).
- Actual pool exhaustion behaviour over a season.

## Evidence-class summary

| Class | Count of material claims |
| --- | --- |
| source-verified | all stage gates and findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-read the whole report set, the prompt `prompts/plan-prompt/program-06-feed-disaster-aid.md`,
`lat.md/information-programs.md`, `lat.md/finance-night.md`, and the synthesis
verification/conflict/overlooked/root-cause documents, then re-derived every finding
from current source.

### Re-verified (source-verified)

- `src/farmbench/engine/disaster-aid.ts` full file: `disasterRecoveryKey:156-162`,
  `disasterRecoveryPaidCents:193-211`, `insuredRecoveryCentsForEvent:165-191`,
  `farmAcreageForAid:110-119`, `aidRequiredDocuments:217-221`,
  `disasterAidStatus:249-316`, `evaluateDisasterAid:355-511` (lag clamp at `:507`,
  notice at `:374-384`, recovery cap at `:457-480`, payment at `:482-506`).
- `src/farmbench/tools/registry/disaster-aid.ts` full file:
  `disasterAidDedupeKey:71-78`, `disasterProgramPrerequisites:43-68`,
  `reportedDay` read `:112`, evaluate call `:157-171`, dedupe `:235-248`, ledger
  `:249-265`, due-year derivation `:266-268`, bucket write `:278-284`.
- `src/farmbench/tools/registry/logistics.ts:2109-2191` (filing tool, required
  documents `:2168-2177`).
- `src/farmbench/tools/registry/quotes.ts:893-926` (kind coercion `:905-906`).
- `src/farmbench/tools/registry/programs.ts:74-127` (`DISASTER_PROGRAMS`),
  `:299-315` (`apply_grant` feed/grazing redirect), `:415-418` (raw due day pattern),
  `:1297-1320` (`close_program_documents` consumes `DISASTER_PROGRAMS`).
- `src/farmbench/engine/non-crop-insurance.ts:99-117` (`claimNoticeMet`).
- `src/farmbench/engine/finance/transfers-night.ts:223-287` (`grantReceiptsNight`).

### Queries used

- `dueYearIndex` over `src/farmbench/engine` and `src/farmbench/tools/registry/programs.ts`
  (located the raw-day pattern at `tools/registry/programs.ts:415-418`).
- `disasterRecoveryKey|disasterAidDedupeKey|disasterRecoveryPaidCents` over
  `src/farmbench` (proved the dedupe helper lives in the tool registry, and the
  `apply_grant` writer at `programs.ts:353-363` shares the key).
- `reportedDay` over `src/farmbench/tools/registry` and `src/farmbench/engine`
  (proved no clock cross-check on the disaster path, unlike insurance `:489`, `:923`,
  `:1221`).
- `DISASTER_PROGRAMS` within `tools/registry/programs.ts` (proved the definition is
  still consumed by `close_program_documents`).
- `grep` failures on `src/farmbench` as a whole were caused by an oversized ripgrep
  record; searches were narrowed to subdirectories and `*.ts`.

### Could not re-verify

- Runtime payment/lag behaviour, pool exhaustion, and event generation for the fixed
  seed: runtime not re-probed. Source arithmetic proves the year-end truncation and the
  double-count, not a runtime outcome.
- Provider schema acceptance of every claim argument: the full check chain was not run.

### Evidence-class summary (enhancement)

| Class | Count of material claims |
| --- | --- |
| source-verified | all 8 findings (6 original + 2 new) and stage gates |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Dispositions: FD-01 corrected, FD-02 confirmed, FD-03 confirmed, FD-04 confirmed,
FD-05 corrected, FD-06 confirmed, NEW-01 new, NEW-02 new.
