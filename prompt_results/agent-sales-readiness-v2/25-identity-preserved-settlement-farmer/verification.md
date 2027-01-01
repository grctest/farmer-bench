# Verification

Re-derived 2026-12-29 from the current `src/` and `lat.md/` tree, with a fixed-seed
(`--seed 1`) dispatcher probe. Evidence classes: `source-verified` and `runtime-probed`.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` | yes | yes | yes | `markets-specialty.ts` line 1533 |
| `src/farmbench/engine/specialty-contracts.ts#ipPremiumCents` | yes | yes | yes | `identityPreservedSettlementCents` line 385 |
| `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` | yes | yes | yes | `sample_lot` (line 682), `settle_specialty_contract` (line 1252), `market-system.ts` line 1780 |
| `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete` | yes | yes | yes | `specialtyIdentityGates` |
| `src/farmbench/engine/specialty-contracts.ts#isolationDistanceMet` | yes | yes | yes | `specialtyIdentityGates` |
| `src/farmbench/engine/specialty-contracts.ts#offTypeToleranceMet` | yes | yes | yes | `specialtyIdentityGates` |
| `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet` | yes | yes | yes | `specialtyIdentityGates`, `input-market.ts` |
| `src/farmbench/engine/specialty-contracts.ts#FAILED_LOT_DISCOUNT_CENTS_PER_BU` | yes | yes | yes | `failedLotPriceCents` default, `settle_specialty_contract` |
| `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | yes | yes | yes | `tools/registry.ts` line 172 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation tool |

Zero-caller helper found: `specialtyContractDeadlines` (`markets-specialty.ts` line 109) — F9.

## `lat.md` references

- `lat.md/compliance-trade.md` — Specialty contracts and identity preservation — resolved.
- `lat.md/marketing-channels.md` — Specialty contracts — resolved.
- `lat.md/catalog-domains.md` — resolved.

## Dispatcher probes (`run/`, seed 1)

| Probe / arm | Result |
|---|---|
| `run/probe-identity-preserved.ts OBSERVE` (raw: `run/probe-identity-preserved.output.jsonl`) | 6 specialty tools reachable; `get_specialty_terms` OK; signing does not appear in observation; only a contract with `deliveryDay:20` shows a deadline, `amountCents:null`. |
| `run/probe-identity-preserved.ts PURE` | gate flips for isolation/cleanout/offType/refuge/audit/SKU each clear `allMet`; helper premium 800 is not capped; conforming 1,300,000c vs failed 460,000c. |
| `run/probe-identity-preserved.ts IP_CORN` | planted seed-corn + `seedLotId`, filed all docs, 80 m isolation, `clean_implement` OK (2,500c), `prep_bin` OK → `sample_lot` `approvedSku:false, cleanout:false, offType:false`; `settle_specialty_contract` `IDENTITY_GATES_FAILED`, `cashDelta:0`; observation `credentialsPresent:false`. |
| `run/probe-identity-preserved.ts ETHANOL` | harvested corn, signed ethanol contract + 3 docs → `settle OK`, `priceCentsPerUnit:386`, `ipPremiumCentsPerBu:25`, `payableCents:41100`, `cashDelta:41100`; caller price `99999` echoed in `ignoredArgs`, settled at 411. |
| `run/probe-identity-preserved.ts NOCONTRACT` | settle with no contract → `OK`, `cashDelta:41100`, `contracts:null`. |
| `run/probe-diversion.ts` | canola `IDENTITY_GATES_FAILED` without diversion; `diversion:'feed'` → `OK`, `failedPriceCentsPerBu:1010`, `grade:'feed'`, `cashDelta:101000`. |
| `run/probe-bin-cleanout.ts` | `store_grain` + `prep_bin` → `cleanout:true`, `cleanoutEvidence:'met'` with `cleanoutHoursRequired:1` (zero machines). |
| `run/probe-contract-gate.ts` | `MISSING_DOCUMENT` until docs filed; `DELIVERY_WINDOW_NOT_OPEN` before delivery day; sign response reported 240 for a persisted 200. |
| `run/probe-season.ts` | 255-day seed-1 season from day 110: plant OK at 110, harvest queued at 239, work order never completed inside the year; no specialty settlement reached. See [08-settlement-and-evidence.md](08-settlement-and-evidence.md). |

## Post-implementation verification (2026-12-30)

Commands run against the fixed tree (narrow, targeted only):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` | **PASS** — 10/10 new regression tests |
| `bun test tests/unit/engine/ip-identity-state-gates.test.ts` | **PASS** — 7/7 |
| `bun test tests/unit/tools/p0-specialty-gates-integrity.test.ts` | **PASS** — 6/6 |
| `bun test tests/unit/engine/specialty-settle-input.test.ts` | **PASS** — 10/10 |
| `bun test tests/unit/w3-apiary.test.ts` | **PASS** — 12/12 (stale early-day fixture updated to the published window) |
| `bun test tests/unit/entity-readiness/crops-canola.test.ts` | CAN-16 diversion/no-diversion **PASS**; 2 unrelated CAN-12 planting-window failures remain in the shared tree |
| `bun test tests/unit/v6-markets-storage.test.ts` | specialty contract idempotency **PASS**; 4 unrelated spot-sale/custom-job schema failures remain in the shared tree |
| `bun test tests/unit/tool-schema-parity.test.ts` | 6/7 **PASS**; 1 unrelated `sell_spot.lotValueCents` failure remains in the shared tree |
| `bunx biome check <15 touched files>` | **PASS** — no errors (warnings/info only) |
| `run/probe-identity-preserved.ts IP_CORN` | **PASS** — gates `allMet: true`, settle `OK`, `ipPremiumCentsPerBu: 50`, cash delta > 0 |
| `run/probe-identity-preserved.ts PURE` | **PASS** — conforming 800c helper settlement capped to 1,000,000c; `premium_alfalfa` 500; gate flip independence 6/6 |
| `run/probe-identity-preserved.ts ETHANOL` | **PASS** — signed contract + docs settle `OK`; caller price echoed in `ignoredArgs` |
| `run/probe-identity-preserved.ts NOCONTRACT` | **PASS** — returns `SPECIALTY_PROGRAMME_REQUIRED`, `cashDelta: 0` |
| `run/probe-identity-preserved.ts OBSERVE` | **PASS** — credentials slice present; signing `ip_corn` with a day before 240 now returns `VALIDATION_ERROR` (intentional) |
| `lat check` | My updated/added `lat.md` references (`specialty-contracts.ts#MAX_IP_PREMIUM_CENTS_PER_BU`, `specialtyContractDeadlines`, test section `ip-identity-preserved-settlement`) resolve; the command still reports ~260 pre-existing repo-wide errors |
| `bun run types` | **Environment-limited** — `tsc --noEmit` did not finish within 300s (terminated by timeout; the tree is large and other agents are editing concurrently) |

### Behavior changes to refresh in golden/reference artifacts (not regenerated here)

- `credentials.identityPreserved` rows gained `gates`, `failed`, `sampleId`,
  `cleanoutEvidence`; `credentials.specialtyContracts` is new.
- `premium_alfalfa.premiumCentsPerBu` changed 800 → 500.
- `sign_specialty_contract` rejects delivery days earlier than the published programme day.
- Non-florist contract shortfall now prices at 15 cents/unit; late/short settlement moves
  counterparty standing.
- Failed-gate `diversion: 'feed'` applies to any programme with a commodity quote.
