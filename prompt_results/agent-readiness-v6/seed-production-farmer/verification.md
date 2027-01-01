# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No dispatcher probe, no `bun test`, no live provider.

## Method

- Evidence class for every claim in this report: **source-verified** (plus read-only module import for registry/schema/opening state).
- Registry/schema checks imported `TOOL_REGISTRY`, `providerVisibleTools` and `exportToolSchemas` once, read-only; no tool was invoked and no tick was advanced.
- Opening state came from a read-only `createRun({ seed: 'scenario-crops-only' })`: ruleset `realism_v1`, difficulty `standard`, observability `full`, `F-001` 40 ac, cash 10,000,000¢, clock year 0 day 1 morning.
- Prior reports and the audit note were used only as leads for finding ids and probe targets; current status is derived from current source.

## Prompt-cited symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` (non-test, non-JSON) | Live caller path |
|---|---|---|---|---|---|
| `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` | yes | yes (line 593) | yes | 4 | `seedSkuGateMet`, `refugeRequirementForSeedProduct` |
| `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` | yes | yes (line 630) | yes | 7 | plant creation, activation, identity gates, web projection |
| `src/farmbench/engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` | yes | yes (line 315) | yes | 5 | `specialtyIdentityGates`, `record_isolation`, market readouts |
| `src/farmbench/engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT` | yes | yes (line 422) | yes | 5 | `refugeComplianceMet`, web projection; `input-market` uses the synced literal `REQUIRED_REFUGE_PCT` |
| `src/farmbench/engine/specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS` | yes | yes (line 392) | yes | 4 | `stewardshipAudit`, `postStewardshipFine`, `relicense_seed` |
| `src/farmbench/engine/specialty-contracts.ts#plantingBlocked` | yes | yes (line 395) | yes | 7 | activation and specialty settlement |
| `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | yes | yes (line 154) | yes | 3 | assembled into `TOOL_REGISTRY` at `registry.ts:198` |
| `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS` | yes | yes (line 168) | yes | 5 | `applyPlaybookAssetEffect` replant seed lot |
| `relicense_seed` tool | yes | yes (`inputs.ts:516`) | tool visible/exported | 5 | `inputsToolEntries`; handler `inputs.ts:524` |

No prompt-cited symbol is missing or exported without a live caller. Note that `relicense_seed` resolves and runs, but the finding SP-07 is that it does not restore settlement eligibility — resolution alone is not liveness of the complete loop.

## Registry / provider-surface check (read-only import)

| Tool | Phase | Domain | `available` | Prerequisite | Placeholder | Agent-safe | Provider-visible | Exported schema |
|---|---|---|---|---|---|---|---|---|
| `order_input` | M/A/E | inputs | none | none | no | yes | yes | yes |
| `relicense_seed` | M/A/E | inputs | none | none | no | yes | yes | yes |
| `plant_field` | `*` | field_work | none | none | no | yes | yes | yes |
| `start_work_order` | M/A/E | scheduler | none | none | no | yes | yes | yes |
| `record_isolation` | M/A/E | markets | none | none | no | yes | yes | yes |
| `sample_lot` | M/A/E | markets | none | none | no | yes | yes | yes |
| `sign_specialty_contract` | M/A/E | markets | none | none | no | yes | yes | yes |
| `file_specialty_document` | M/A/E | markets | none | none | no | yes | yes | yes |
| `settle_specialty_contract` | M/A/E | markets | none | none | no | yes | yes | yes |
| `get_specialty_terms` | `*` | markets | none | none | no | yes | yes | yes |
| `harvest_field` | `*` | field_work | none | none | no | yes | yes | yes |
| `sell_spot` | E | markets | none | none | no | yes | yes | yes |
| `manage_storage` | M/A/E | storage | none | none | no | yes | yes | yes |

Schema checks from the same read-only import:
- `relicense_seed`: `additionalProperties: false`; `seed_lot_id` present, **`seedLotId` absent** (SP-10), while the description says to call with `seedLotId`.
- `order_input`: admits `purity`, `vigor`, `saved_seed`, `trait_licensed`, `germ_tested`, `refuge_acres`, `seed_lot_id` (SP-05 surface).
- `plant_field`: admits `seedSkuId` and `usedSavedTraitSeed`/`savedTraitSeed`, admits `seed_lot_id` but not `seedLotId`.
- `start_work_order`: admits `usedSavedTraitSeed`/`savedTraitSeed` and `seedSkuId`.

## Caller trace summary

| Named helper | Callers in `src/farmbench` | Notes |
|---|---|---|
| `isApprovedSeedSku` | `seedSkuGateMet` (`specialty-contracts.ts:643`), `refugeRequirementForSeedProduct` (`input-market.ts:1193`) | both reachable, but `seedSkuGateMet` short-circuits on `undefined` programme |
| `seedSkuGateMet` | `registry-work-order-planting.ts:1374,2155`, `registry-work-order-activation.ts:748`, `specialtyIdentityGates` (`specialty-contracts.ts:1234`) | live at creation, activation and settlement |
| `IP_ISOLATION_REQUIRED_M` | `specialty-contracts.ts:1255`, `record_isolation` (`markets-specialty.ts:346,744`), `deriveIdentityRecord` (`:344`) | live; `record_isolation` may no-op on unknown target |
| `REFUGE_REQUIRED_PCT` | `refugeComplianceMet` (`specialty-contracts.ts:428`) | live helper, but no programme requires it (SP-06) |
| `SAVED_TRAIT_SEED_FINE_CENTS` | `stewardshipAudit` (`specialty-contracts.ts:417`), `relicense` (`inputs.ts:541`) | fine not idempotent |
| `plantingBlocked` | activation (`:712`), settlement (`markets-specialty.ts:857`) | caller-flag based; lot-state checks live elsewhere |
| `postStewardshipFine` | `registry-work-order-planting.ts:1220`, `registry-work-order-activation.ts:734` | no `onceKey` |
| `seedLotPlantingEligibility` | `registry-work-order-planting.ts:1237` | live |
| `byproductSaleGate` | `settlement-guard.ts:87`, `markets-specialty.ts:929`, `market-system.ts:1731`, `market-channels.ts:509`, `observe-views.ts:1712` | refuses every seed product id |
| `seedProductionContractCents` | `observability.ts:661` (advisory readout only) | no settlement caller |

## lat.md references

| Reference | Resolved | Use |
|---|---|---|
| `lat.md/lat.md` | yes | graph index |
| `lat.md/tool-catalog.md` | yes | tool-domain map |
| `lat.md/tool-plumbing.md` | yes | handler map |
| `lat.md/tools.md` | yes | registry/dispatcher/schema contract |
| `lat.md/compliance-trade.md#Finance, certification and program authority` | yes | certification/program authority contract |
| `lat.md/marketing-channels.md#Specialty contracts` | yes | IP premiums, isolation, failed-lot pricing |
| `lat.md/enterprise-economics.md#Varieties and soil grading` | yes | variety/seed authority |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes | coverage/calibration methodology |
| `lat.md/runner-scripts.md#Stress packs and scenario families` | yes | sweep families (no seed-production lens, SP-12) |
| `lat.md/web-client.md#Seed production card` | yes | UI card claiming planting an approved SKU starts a seed crop |

All non-test Markdown files directly under `lat.md/` were read (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`.

## Summary

- Anchors checked: 9; missing: 0.
- Prompt tools registered, provider-visible, exported: 13/13.
- Registry/schema gaps found: 1 (`relicense_seed` missing `seedLotId` in the closed schema; SP-10).
- Findings recorded: 13 (2 Critical, 5 High, 3 Medium, 3 Low).
- Runtime probe: not performed. No profitability claim, no fixed-seed terminal result, no `bun test` or check chain.
- Files written: this report only under `prompt_results/agent-readiness-v6/seed-production-farmer/`; `src/`, `tests/`, catalogs, config, `lat.md/` and any `prior/` or `probes/` folders were left untouched.

## Post-remediation verification (2026-12-31)

Commands run against the current working tree (each wrapped in a 180 s timeout; no full-suite or directory-wide sweep):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/agent-readiness-v6-seed-production-farmer.test.ts` | **pass** — 8 tests, 22 assertions (SP-C1 positive/negative, SP-01 once-key, SP-03 fail-closed, SP-06 refuge, SP-10 schema, SP-12 scenario+lens) |
| `bun test tests/unit/engine/wave2-input-relicense.test.ts` | **pass** — 1 test (camelCase `seedLotId` accepted by `relicense_seed` schema) |
| `bun test tests/unit/engine/ip-identity-state-gates.test.ts` | **pass** — 8 tests (sample_lot identity gates, refuge fail-closed, saved-seed fine, seed-order refuge/audit persistence) |
| `bun test tests/unit/engine/specialty-input-depth.test.ts` | **pass** — 10 tests (programme docs, seed-order deposit/cancel/refuge) |
| `bun test tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` | **pass** — 9 tests (includes F25-10 saved-seed quality/licence rejection and F25-07 relicense idempotency) |
| `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` | 17 pass / 1 fail — the single failure is an unrelated pre-existing `plant_field` schema alias gap (`operator` not admitted; test passes `operator: 'W-owner'`); the cleanout, identity-gate, 40¢ feed-diversion, isolation-unknown-id and precision tests all pass |
| `bun test tests/unit/engine/scheduler-gate.test.ts -t "planting activation enforces"` | **pass** — 1 test (caller saved-seed flags now echoed as `ignoredArgs`, persisted lot still gates) |
| `bunx biome check` on all touched source and test files | **clean for changed files** (pre-existing `noShadow` warnings remain elsewhere in large files) |

Summary of post-remediation state:

- SP-C1: `condition_seed_lot` + `sell_seed` implemented; positive conditioning/sale, contaminated `SEED_DISPOSAL`, and unconditioned refusal all pass.
- SP-C2: cleanout evidence via `clean_implement` and machinery state; existing cleanout tests pass.
- SP-01: per-lot once-key fine and caller-flag echo verified.
- SP-03: `seedSkuGateForContract` fails closed (`UNKNOWN_CONTRACT`) verified.
- SP-04: seed-chain snapshot survives a consumed seed lot (positive conditioning test).
- SP-05: saved-seed purity/licence claims rejected; engine clamps saved germination/vigour.
- SP-06: refuge requirement and shortfall gates fire for `ip_corn`.
- SP-07: relicense is idempotent and clears the settlement audit flag.
- SP-08: fail-closed premium rejection and explicit feed-diversion 40¢/bu discount both verified.
- SP-09: `record_isolation` rejects unknown targets.
- SP-10: `relicense_seed` schema admits `seedLotId`.
- SP-11: field advisory names `condition_seed_lot`/`sell_seed` enabling tools.
- SP-12: `seed-production-year` scenario and `v6-seed-production-farmer` lens published.
