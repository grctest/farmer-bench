# 01 - Orientation

Can `buildObservation` expose lot lineage, custody gaps and audit status before
a sale?

**Answer: partially.** Per-lot lineage is exposed honestly. Chain-audit status
is exposed as a count of stored records rather than a count of duties, and the
apiary orientation tool that advertises custody state does not actually return
it.

## Docs cited

- `lat.md/compliance-trade.md` (Chain audit and verification; Records and
  logbooks; Food safety).
- `lat.md/crops.md` (Engine-authoritative settlement).
- `lat.md/tools.md` (Observations).
- `lat.md/tool-domains.md` (Registry groups; Schema fallbacks).

## What the loop exposes (source-verified)

| Surface | Symbol | What it shows |
|---|---|---|
| Sales slice, per lot | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` at lines 1360-1361 | `traceable: traceabilityComplete(lot)`, `provenanceLotId: traceabilityLotId(lot)`, plus `enablingTool: 'sell_spot'` |
| Credentials slice | `src/farmbench/engine/observe-views.ts` lines 1677-1694, assembled at 1725-1744 | `chain: {complete, missing, waived, outstanding, enablingTool:'get_chain_audit'}` and `honeySaleBlocked` |
| Full audit report | `src/farmbench/tools/registry/foundation.ts` lines 195-202 (entry), 1158-1160 (handler) | `get_chain_audit` returns `chainAuditReport(state)` including per-duty rows, summary, last audit day and `traceable` |
| Duty registry | `src/farmbench/tools/registry/w3-read-tools.ts` lines 600-640 | `get_lifecycle_duties` publishes each chain, duty, due window, operator minutes, enabling tools and the matching audit row |
| Food-safety desk | `src/farmbench/tools/registry/w3-read-tools.ts` lines 401-489 | Per-herd withdrawal, per-lot `traceable`/`traceabilityLotId`, hold and `saleBlock`, honey withdrawal, fine constant |
| Apiary quality | `src/farmbench/tools/registry/foundation.ts` lines 1144-1157 | `get_apiary_quality` returns only `apiaryQuality(...)` |

The observation type is explicit about the two lot fields:
`src/farmbench/engine/observe.ts` lines 2227-2229 declare `traceable`,
`provenanceLotId` and `enablingTool` on the sales-lot row, and lines 2358-2365
declare the chain block on `credentials`.

## What is broken or missing for an AI agent

1. **The chain block counts records, not duties.** `observe-views.ts` lines
   1679-1694 filters `state.chainAudit?.records`; a duty with no record is
   invisible. With no records at all the whole block is `null`, even though
   `chainAuditReport` would publish 31 missing duties. An agent reading the
   observation sees "no chain" where `get_chain_audit` says "31 duties missing".
2. **No `traceable` flag in the chain block.** The observation does not carry
   `chainAuditReport(state).traceable`, so the agent cannot see that the
   honey/co-op outlet will refuse before it tries. It sees `honeySaleBlocked`,
   which only covers the apiary withdrawal clock
   (`src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, lines 1024-1039),
   not the chain gate.
3. **A `traceable:false` lot row names only `sell_spot`** as its enabling tool
   (`observe-views.ts` line 1363). There is no remedy field for lineage.
4. **`get_apiary_quality` overpromises.** Its description says it returns
   "chain-of-custody audit state" (`foundation.ts` line 193), but the handler
   returns only `apiaryQuality(...)` and `src/farmbench/engine/apiary-quality.ts`
   contains no chain-audit read at all.

## Probe F - the registered tool handlers

The real `get_chain_audit` handler was invoked on a minimal state with no chain
records:

```
get_chain_audit summary: {"complete":0,"missing":31,"waived":0,"total":31}
get_chain_audit traceable: false
get_chain_audit rows: 31
```

Source: `foundationToolEntries` from
`src/farmbench/tools/registry/foundation.ts`, `audit.invoke(state, {}, {})`.
This is the honest view; the observation slice above is the one that disagrees.

<a id="provider-schema-check"></a>
## Provider schema check

`record_chain_audit` has no per-tool entry in
`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, but
`src/farmbench/tools/registry.ts#mutationToolArgKeys` (lines 391-413) keeps
argument keys whose words appear in the tool description. A probe of
`fallbackArgKeysFor('record_chain_audit')` contains `chainId`, `dutyId`,
`status`, `evidenceTool` and `note`, so a native tool caller can express the
call. This bullet of the prompt passes.

## How to fix

- In `src/farmbench/engine/observe-views.ts` (around lines 1677-1694), replace
  the raw record count with `chainAuditReport(state)`: publish `traceable`,
  `summary`, and the per-duty `outstanding` list so the observation and
  `get_chain_audit` cannot disagree.
- In the sales-lot row, add a lineage remedy (`enablingTool` for
  `traceable:false`) once a real remedy exists (see 07-remediation).
- Either return the apiary chain rows from `get_apiary_quality`
  (`foundation.ts` handler) or narrow the description at line 193 to what is
  returned.
