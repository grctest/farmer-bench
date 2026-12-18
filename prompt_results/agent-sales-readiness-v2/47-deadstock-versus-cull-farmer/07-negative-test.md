# Stage 7 — Negative test: attempt to sell deadstock

**Verdict: Pass with gaps.**
When a dead animal exists as an individual record, every sale outlet refuses with the explicit,
registered domain code `DEADSTOCK_NOT_SALEABLE` and posts no cash. When deadstock exists only as a
death movement, the sale is not refused at all (silent). Paid disposal through `manage_predation`
returns `OK` but does not clear the gate, and the live-animal sale itself can create deadstock that
blocks the next sale.

## What the docs promise

- `lat.md/error-model.md#Tool result codes`: engine-emitted refusals are registered in the accepted
  union and the domain-rejection set so a block "stays a domain rejection instead of degrading into
  `HARNESS_ERROR`".
- `lat.md/tool-plumbing.md#Livestock tools`: "A deadstock sale uses
  `DEADSTOCK_REJECTION_CODE`, which resolves to the registered `DEADSTOCK_NOT_SALEABLE`; the cull
  path in `animalCareEntries` forwards that engine gate code directly, so both outlets keep the
  same explicit rejection."
- `lat.md/livestock.md#Herds`: live sale and loss paths settle removed book value through the
  common ledger.

## What the code does / observed result

| Attempt | Path | Result | Cash |
|---|---|---|---|
| `manage_livestock sell` with a dead individual id | `sellLivestock` → `liveHeadSaleGateBlock` → `livestockSaleGate:668-685` | `DEADSTOCK_NOT_SALEABLE`, reason "has dead stock that must be disposed of, not sold", `enablingTool`, `blockedIds` | none |
| `manage_livestock sell` unscoped, herd has a dead individual | same | same explicit rejection | none |
| `cull_livestock` | `liveHeadSaleGateBlock` (`animal-care.ts:1038-1040`) | explicit `DEADSTOCK_NOT_SALEABLE` with `enablingTool` | none |
| `process_livestock` | `livestockSaleGate` (`animal-care.ts:1283-1314`) | explicit code, but **no `enablingTool` in data** | none |
| `send_to_processing` | `livestockSaleGate` (`markets.ts:1533-1565`) | explicit code, but **no `enablingTool` in data** | none |
| `sell_product` for a species whose herd has deadstock | `registry-livestock-sales.ts:418-463` | explicit code + `enablingTool` | none |
| `manage_livestock sell` naming an animal with `status: 'culled'` | `saleGateForHerd` via `livestockSaleGate` (`livestock-cohorts.ts:1782-1793`) | `DEADSTOCK_NOT_SALEABLE` + `enablingTool`; the later explicit check (`registry-livestock.ts:2851-2870`) is unreachable defence | none |
| Deadstock existing only as a death movement (no dead individual) | gate reads `individuals` only | **no rejection**: sale proceeds | cash posted for live head |
| `manage_predation dispose` then sell | `predation.ts:747-779` does not remove dead rows | dispose `OK` and paid; later sale still `DEADSTOCK_NOT_SALEABLE` | disposal cost paid |
| `husbandry_task task:dispose` then sell | `animal-care.ts:775-789` removes dead rows | gate clears | disposal cost paid |

The rejection code is in both `CANONICAL_TOOL_ERROR_CODES` and `DOMAIN_REJECTION_CODES`
(`src/farmbench/tools/tool-codes.ts:197,745`), so it is a `rejected` status, not a harness error.

## What works

- No phantom revenue for represented deadstock: the refusal precedes head removal and every ledger
  posting.
- The refusal is explicit and carries the herd id and blocked animal ids.
- Disposal is the documented cure and does clear the gate.

## What is broken or missing for an AI agent

1. **Silent pass for unrepresented deadstock** (aggregate mortality, sentinel flocks): the sale
   succeeds for live head and the carcass stays outstanding with no signal at the sale.
2. **False-positive disposal**: `manage_predation dispose` reports success and charges cash but the
   sale stays blocked; an agent has no way to know which disposal clears the gate.
3. **Missing remedies** in `process_livestock` and `send_to_processing` (the scoped `sellLivestock`
   branch is covered by the gate; its later explicit check is redundant defence).
4. **Self-inflicted deadstock**: transport mortality in `sellLivestock` marks individuals dead
   (`removeHeadAndValue(..., {status:'dead'})`, `registry-livestock.ts:2950-2953`) and records a
   `dispose` care task without paying disposal or removing the rows (`:2999-3001`), so the next
   sale can be refused by carcasses created by the previous one.
5. **Wrong enabling tool** on the refusal that does carry one: `manage_livestock
   action:depopulate` instead of `husbandry_task task:dispose`
   (`livestock-sale-gate.ts:124-137`).

## Fixes

- Make the sale gate's deadstock test include outstanding death movements (shared helper from
  stage 2), so unrepresented deadstock is refused with the same code.
- Remove dead rows in every paid disposal (predation and husbandry through one helper), and report
  `clearsDeadstock: true` in the disposal result.
- Copy `enablingTool` into every refusal payload (`process_livestock`, `send_to_processing`, scoped
  `sellLivestock`).
- In `sellLivestock`, settle the transport-mortality disposal cost and remove its rows before
  returning, or do not record a `dispose` task for it.
- Point `DEADSTOCK_NOT_SALEABLE` at `husbandry_task` + `task: dispose`.

## Evidence ledger

| Claim | Evidence | Label |
|---|---|---|
| Explicit refusal, no cash | `livestock-sale-gate.ts:668-685`; `registry-livestock.ts:2640-2717,2851-2870` | source-verified |
| Code is a domain rejection | `tool-codes.ts:197,745` | source-verified |
| Silent for movement-only deadstock | `livestock-sale-gate.ts:668-674` reads `individuals` | source-verified |
| Predation dispose leaves gate blocked | `predation.ts:747-779`; `animal-care.ts:775-789` | source-verified |
| Missing enabling tools | `animal-care.ts:1291-1314`; `markets.ts:1538-1564`; `registry-livestock.ts:2859-2869` | source-verified |
| Sale-created deadstock | `registry-livestock.ts:2950-2953,2999-3001` | source-verified |
