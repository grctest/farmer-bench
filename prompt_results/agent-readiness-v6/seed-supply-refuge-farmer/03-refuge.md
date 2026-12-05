# 64 Stage 3 — Refuge

Trace: order-time `refugeAcres/refugeTotalAcres` → `refugeOrderGate` → planting-side gate → settlement.

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `order_input` handler reads `refugeAcres|refuge_acres|refuge`, `refugeTotalAcres|refuge_total_acres|totalAcres|total_acres`; validates finite/bounds → `VALIDATION_ERROR` with `enablingTool:order_input` | `tools/registry/inputs.ts:291-344` |
| Registration | Same single `order_input` entry (51) | `inputs.ts#inputsToolEntries` |
| Handler | Pre-check `refugeOrderGate(state, orderedProduct.id, {refugeAcres, refugeTotalAcres})`; non-OK returns `{state unchanged, code: refugeGate.code, data}`. Engine `placeInputOrder` re-checks gate for seed category | `inputs.ts:327-344`; `input-market.ts:617-636` |
| Mutation | When gate is OK (the only reachable path today): order proceeds; `seedIdentity{refugeAcres?, refugeTotalAcres?}` persisted on scheduled item then inventory lot; `seedOrderRefugeCheck` (non-strict branch) only reports `refugeChecked/Compliant`, adds `SEED_REFUGE_SHORTFALL` notice if attested short — **does not block** | `input-market.ts:849-958` |
| Night caller | None for refuge; delivery copies `specialtyIdentity` to lot | `input-market.ts#deliverDueInputOrders:1088-1092` |
| State | Persisted evidence: largest `refugeAcres/refugeTotalAcres` across lots/scheduled/fields with matching product (`persistedRefugeAcres`) — but attested caller values are **ignored** by gate (`void attested`, echoed in `ignoredArgs`) | `input-market.ts#persistedRefugeAcres:1187`, `#refugeOrderGate:1231` |
| Observation | `get_input_market.refugeTerms{requiredRefugePct:0.2, enablingTool:'order_input'}` always published; result `refugeChecked/refugeCompliant` | `tools/registry/market-input-read.ts:23-26` |
| Ledger/NAV | No refuge posting; settlement-side `specialtyIdentityGates` in `specialty-contracts.ts:1208-1216` computes `refuge` boolean from record fields — no cash effect found on this path | `engine/specialty-contracts.ts:1208` |
| Evidence class | source-verified (deadness proved by exhaustive document lists) | — |
| Gate verdict | **Not functional** | below |

## Why the gate can never activate (M-64-2, still open — source-verified)

`refugeRequirementForSeedProduct` (`input-market.ts:1145-1184`) requires a
**signed** specialty contract whose `programmeRequiresRefuge(documents)` is
true, i.e. some document string matching `/refuge/i`, checking both
`contract.documents` and `terms.documents`
(`SPECIALTY_PROGRAMME_TERMS`, `engine/specialty-contracts.ts:646ff`).

Every programme's `documents` list was read: `ip_corn, ip_soybean,
malting_barley, high_oleic_soybean, food_grade_oats, food_grade_dry_bean,
ip_sorghum, sunflower_oil, ethanol_processor, fresh_pumpkin, canola_oil,
ware_potato, premium_alfalfa, florist…` — none contains a `refuge` document
(they contain `approved_seed_sku, isolation_record, cleanout_log,
off_type_sample, moisture_record, …`). Signed contracts store the programme's
document list, so the contract side cannot introduce `refuge` either.
Therefore `requirement === undefined` → gate returns
`{code:'OK', data:{required:false}}` for every seed product, always.

`REFUGE_REQUIRED_PCT=0.2` (`specialty-contracts.ts:375`) and
`refugeComplianceMet` (`:378`) are live pure helpers with settlement-side
callers, but no live order/planting caller reaches them through the gate.

## Planting side (M-64-3, still open — source-verified)

In `createPlantingWorkOrder` the refuge check runs only when
`strictPolicyFromInput(input,'refugePolicy')==='strict'`
(`tools/registry-work-order-planting.ts:1405-1434`), i.e. the **caller** must
pass `refugePolicy:'strict'` (or `strict:true`). Default is `'advisory'` →
skipped entirely. Even when forced strict, `seedOrderRefugeCheck(policy:'strict')`
delegates to the same dead `refugeOrderGate`, so `REFUGE_SHORTFALL` cannot
fire. Seeds can therefore be ordered and planted with zero refuge evidence.

Also note the gate's persisted-evidence design deadlock: gate ignores attested
values and reads persisted `specialtyIdentity.refugeAcres`, which is only
written by a successful order — the first refuge-requiring order could never
satisfy it. The exact fix must persist attestation on that first order or
derive refuge from planted fields (see findings).

## Gate verdicts

- **Exposed: Partial** — `refugeTerms` advertises 20% + enabling tool, but no
  tool/schema path can satisfy a requirement that never activates. Misleading.
- **Reachable: Fail** — a compliant agent cannot reach a refuge-checked order.
- **Executed: Fail** — gate returns OK unconditionally (for seed products).
- **Effective: Fail** — refuge share never changes any order/planting outcome.
- **Observable/recoverable: Partial** — attestation-only check reports
  `refugeChecked/Compliant` and `SEED_REFUGE_SHORTFALL` notice (non-blocking);
  shortfall codes `REFUGE_REQUIRED/REFUGE_SHORTFALL` exist but are unreachable.
- **Settled/durable: N/A** (no posting); persisted identity fields do survive delivery.
- **Repeatable/economical: Fail** for the refuge mechanic specifically.

Findings → **64-M1 (M-64-2)**, **64-M2 (M-64-3)**.
