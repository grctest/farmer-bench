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
