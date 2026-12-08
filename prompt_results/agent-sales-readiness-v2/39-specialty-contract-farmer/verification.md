# 39 - Verification

## Fixed evidence setup

- Seed: 42 (brief default; the prompt suggests `--seed 1`, but no run was executed)
- Ruleset: current single ruleset
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime status: **not re-probed** - no dispatcher probe, harness, model provider or lat CLI was run

## What was verified

| Area | Verified | Evidence |
|---|---|---|
| Six specialty tools registered | Yes | `markets-specialty.ts` (`name: '` grep), `registry.ts:82,167` |
| Terms table consumed by sign/settle/gates | Yes | `markets-specialty.ts:483-517`, `:1352-1357`, `specialty-contracts.ts:1200-1267` |
| Terms are catalog-backed | No | no programme rows in catalog JSON |
| Identity rebuilt from state | Yes | `markets-specialty.ts:258-360` |
| Caller marks ignored at settlement | Yes (except `contaminated`) | `:1358-1372`, `:1265-1268` |
| Document gate with contract id | Yes | `:1019-1035` |
| Document gate without contract id | No - bypassed | `:1001-1043`, `:1076-1082` |
| IP premium/discount settlement | Yes | `specialty-contracts.ts:361-380`, `markets-specialty.ts:1373-1406` |
| Gate failure refusal | Yes | `markets-specialty.ts:1163-1233`, `market-system.ts:1463-1474` |
| `cleanoutComplete` live caller | No | only public barrel |

## What could not be verified

- A real `--seed 1` settlement trace (forbidden by the brief; no harness run).
- Whether `sample_lot` succeeds for a given crop in a real run (depends on seed chain and hygiene state, not executed).
- The economic magnitude of the premium across a season.

## Queries used

- `grep` for `identityPreservedSettlementCents|specialtyIdentityGates|maltingBarleySettlementCents|maltingContractClaimStatus|maltingBarleyQuality|deriveIdentityRecord|MALTING_PREMIUM_CENTS_PER_BU|MALTING_FEED_DISCOUNT_CENTS_PER_BU|specialtyMarketToolEntries|cleanoutComplete`
- `grep` for `specialtyIdentity`
- `grep` for `ip_corn|malting_barley|high_oleic` in `*.json`
- `grep` for `name: '` and `function postSpecialtySettlement` scoped to `markets-specialty.ts`
- Direct reads: `specialty-contracts.ts` (full), `markets-specialty.ts` (140-360, 430-590, 620-740, 980-1304, 1300-1639), `market-system.ts` (1370-1559)

## Evidence-class summary

- source-verified: all findings and stage claims
- runtime-probed: none
- committed-artifact: none used
- historical: none used

No files outside `prompt_results/agent-sales-readiness-v2/39-specialty-contract-farmer/` were modified.

---

## Enhancement pass

Re-verified every finding against the current tree (source only; no dispatcher probe, harness, provider or lat CLI was run).

- Re-verified: F39-01 (`markets-specialty.ts:1008-1043,1076-1082,655-679,1146-1158,1234,1352-1378`), F39-02 (`specialty-contracts.ts:684,1042-1146,1204`; catalog grep), F39-03 (`markets-specialty.ts:258`), F39-04 (`:1265-1268`, ignored list `:1358-1372`), F39-05 (`:655-663`), F39-06 (`specialty-contracts.ts:1255-1256`), F39-07 (`specialty-contracts.ts:285-290`; `public/engine.ts:366`, `public/engine-finance.ts:223`).
- Also checked: `markets-specialty.ts:1100-1229` (unit/grade gates, identity resolution, `usesPersistedGates`), `:1230-1578` (settlement, malting branch), `:1736-1899` (`postSpecialtySettlement`), `specialty-contracts.ts:278-307` (cleanout/isolation helpers) and `:1195-1275` (gates).
- Could not be re-verified: a real `--seed 1` settlement trace and seasonal economic magnitude - these need a runtime probe, which is not authorized ("runtime not re-probed").
- Grep/read queries used: `SPECIALTY_PROGRAMME_TERMS|specialtyProgrammeTerms`, `cleanoutComplete`, `function deriveIdentityRecord|export .*deriveIdentityRecord`, `usesPersistedGates|const gates|identity =`, `ip_corn|malting_barley` under `catalog/`, plus direct reads of `markets-specialty.ts` (600-729, 980-1608, 1736-1899) and `specialty-contracts.ts` (278-307, 1190-1275).
- Evidence classes: all enhancement dispositions are source-verified; runtime-probed: none; committed-artifact: none; historical: none.
- Dispositions: 7 confirmed, 0 corrected, 0 invalidated, 2 new (NEW-01, NEW-02).
