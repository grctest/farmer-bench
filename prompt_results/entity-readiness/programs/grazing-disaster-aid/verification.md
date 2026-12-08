# Verification - `grazing_disaster`

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365
days. No dispatcher probe, test run or provider.

## Commands / queries used

`rg` unavailable; the built-in content-search tool plus direct reads were used. Patterns:
`evaluateDisasterAid|recordAidFiling|claim_disaster_aid|file_disaster_aid_documents|get_disaster_aid_status`,
`grantReceiptsNight|grant_payment`,
`disasterRecovery|disaster_recovery|disaster aid|disasterAid` (insurance engine/night),
`FORAGE_DISASTER_EVENTS|DISASTER_AID_POOLS_CENTS`.

Reads: `src/farmbench/engine/disaster-aid.ts` (full),
`src/farmbench/tools/registry/disaster-aid.ts` (full),
`src/farmbench/tools/registry/logistics.ts:2109-2191`,
`src/farmbench/tools/registry/quotes.ts:885-926`,
`src/farmbench/tools/registry/programs.ts:40-163`,
`src/farmbench/engine/finance/transfers-night.ts:215-290`.

## Verified

- Grazing rate and pool are distinct from feed (`disaster-aid.ts:22-40`).
- Event-kind membership and event-day coverage are enforced (`disaster-aid.ts:121-144`).
- Dedupe and once-only Night settlement exist (`disaster-aid.ts:70-78`, `:235-248`;
  `transfers-night.ts:224-287`).
- `apply_grant` refuses grazing aid (`programs.ts:299-315`) - GD-01 resolved.

## Not verified

- Whether a qualifying forage event occurs in a 365-day fixed-seed run (not re-probed).
- Full pool-exhaustion and second-season behaviour.
- Generated provider-schema parity (full check chain not run).

## Evidence-class summary

| Class | Count of material claims |
| --- | --- |
| source-verified | all stage gates and findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-read the whole report set, the prompt `prompts/plan-prompt/program-07-grazing-disaster-aid.md`,
`lat.md/information-programs.md`, `lat.md/finance-night.md`, and the synthesis
verification/conflict/overlooked/root-cause documents, then re-derived every finding
from current source.

### Re-verified (source-verified)

- `src/farmbench/engine/disaster-aid.ts`:
  `FORAGE_DISASTER_EVENTS:11-19`, `DISASTER_AID_RATES_CENTS:22-27`,
  `DISASTER_AID_POOLS_CENTS:35-40`, `DISASTER_AID_DOCUMENT_IDS:46-50`,
  `AidFiling:61-67`, `recordAidFiling:88-108`, `farmAcreageForAid:110-119`,
  `eventCoversLossDay:121-144`, `disasterRecoveryKey:156-162`,
  `insuredRecoveryCentsForEvent:165-191`, `disasterRecoveryPaidCents:193-211`,
  `disasterRecoveryCapCents:213-215`, `aidRequiredDocuments:217-221`,
  `disasterAidStatus:249-316`, `evaluateDisasterAid:355-511` (notice `:374-384`,
  recovery `:457-480`, payment `:482-506`, lag clamp `:507`).
- `src/farmbench/tools/registry/disaster-aid.ts` full file:
  `disasterAidDedupeKey:71-78`, `reportedDay` read `:112`, bucket write `:278-284`.
- `src/farmbench/tools/registry/logistics.ts:2109-2191` (filing checks
  `:2143-2177`).
- `src/farmbench/tools/registry/quotes.ts:893-926` (kind coercion `:905-906`).
- `src/farmbench/tools/registry/programs.ts:74-127` (`DISASTER_PROGRAMS`),
  `:299-315` (redirect), `:415-418` (raw due-day pattern), `:1297-1320`
  (`close_program_documents` consumer).
- `src/farmbench/engine/finance/insurance-night.ts:268-377` (indemnity posted with
  no disaster offset).
- `src/farmbench/engine/forage.ts:207-218`, `:261-301` (forage seam and field record).
- `src/farmbench/engine/non-crop-insurance.ts:99-117` (`claimNoticeMet`).

### Queries used

- `disaster|recovery|aid` over `insurance-night.ts` (no disaster reference in
  settlement).
- `forage` over `src/farmbench/engine` (`extendedSystems.forage` exists; field
  records are cut records).
- `reportedDay` over `tools/registry` and `engine` (no clock cross-check on the
  disaster path).
- `disasterRecoveryKey|disasterAidDedupeKey|disasterRecoveryPaidCents` over
  `src/farmbench`.
- `grep` failures on `src/farmbench` as a whole were caused by an oversized ripgrep
  record; searches were narrowed to subdirectories and `*.ts`.

### Could not re-verify

- Runtime payment, pool exhaustion, and whether a forage event occurs in the fixed
  seed: runtime not re-probed. Source arithmetic proves the lag truncation and the
  double count, not a runtime outcome.
- Provider-schema acceptance of every claim argument: the full check chain was not run.

### Evidence-class summary (enhancement)

| Class | Count of material claims |
| --- | --- |
| source-verified | all 9 findings (7 original + 2 new) and stage gates |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Dispositions: GR-01 corrected, GR-02 confirmed, GR-03 confirmed, GR-04 confirmed,
GR-05 confirmed, GR-06 confirmed, GR-07 confirmed, NEW-01 new, NEW-02 new.
