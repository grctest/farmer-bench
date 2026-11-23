# Stage 4 — Audit report

The question: is `chainAuditReport` more than a notice, and does any sale tool read it? The report is a real computation over durable rows — not a fabricated notice — but its **only** production consumer is the read-only `get_chain_audit` tool. No sale, residue check, grade adjustment, NAV bucket or buyer-standing path reads it. For the persona's purposes the report is advisory-only.

## What works

- `chainAuditReport` (`src/farmbench/engine/chain-audit.ts#chainAuditReport:33-82`) walks `LIFECYCLE_CHAINS × duties`, finds the latest matching record per duty (`:36-40`), labels unrecorded duties `missing` (`:42-50`), copies `status`/`evidenceTool`/`note` from records (`:51-63`), and computes `complete`/`missing`/`waived`/`total` counts (`:66-74`). [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- It is exposed through a real dispatcher entry: `get_chain_audit` (`src/farmbench/tools/registry/foundation.ts:103-107`, domain `chains`, order 134) with handler `{ state, code:'OK', data: chainAuditReport(state) }` (`:582-583`). The tool appears in the canonical registry assembled from domain entries (`src/farmbench/tools/registry.ts#listTools`). [[lat.md/tool-domains#Tool domains#Registry groups]]
- `get_apiary_quality` (`foundation.ts:95-100`) separately surfaces per-colony `chainAudit` rows (`:413`) and buyer standing, so beekeepers can see colony custody entries.

## What is broken or missing for an AI agent

- **One reader, and it is a read tool.** A full caller trace across `src/` and `tests/` finds `chainAuditReport` referenced only in `chain-audit.ts:33`, `foundation.ts:9,583` and tests. There is no call in `registry-livestock-sales.ts`, `registry/markets.ts`, `markets-specialty.ts`, `market-sale-paths.ts` or `scoring.ts`. The report cannot change acceptance or price.
- **No sale tool reads `state.chainAudit`.** `sellLivestockProduct` reads lot grade, apiary/honey grade, shell quality, withdrawal and `traceabilityComplete` (`registry-livestock-sales.ts:224-281`) but never the audit report. Grain sales read market price, grade and counterparty standing (`market-sale-paths.ts:110-189`; `logistics.ts:756-763`) but never audit rows.
- **The report's headline is permanently red.** `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts:404-411`) defines 5 chains; `recordChainAudit` is called only for `livestock-herd` and `apiary-season` duties (`registry-livestock-followups.ts:92-760`, `registry-apiary-harvest.ts:253-281`). Crop-season, dairy-day and value-added duties therefore always report `missing`, including the value-added `traceability` duty whose documented consequence is foreign-matter risk at sale (`lifecycle-chains.ts:381-386`).
- **Two disconnected audit stores.** `chainAuditReport` reads `state.chainAudit.records` (`chain-audit.ts:34`), while the apiary tool writes and reads `entry.chainAudit` on each colony (`registry-apiary-harvest.ts:221-222,310-312`; `foundation.ts:413`; validated at `src/farmbench/engine/state/invariants-livestock.ts:380`). An agent can see "chainAuditRows" from honey harvest and a different, mostly-missing global audit report with no reconciliation.

## How to fix

1. Have `sellLivestockProduct` and `sellSpotLot`/`settle_elevator` accept an audit-derived completeness factor from `chainAuditReport` and feed it into the price or rejection term; at minimum, pass a `counterpartyScore` derived from audit completeness into `settledLotPrice` (`market-sale-paths.ts:123-135`).
2. Unify the two stores: write apiary/dairy/crop duty completions into `state.chainAudit.records` via `recordChainAudit`, and make `get_apiary_quality` read the same rows.
3. Add alerting in `buildObservation` (`src/farmbench/engine/observe.ts:935-969`) so a `missing` audit duty surfaces with an `enablingTool` before sale.
4. Add a test asserting a sale receipt's price/rejection differs when the report's completeness changes.

## Evidence

Source-verified: `chain-audit.ts:33-82`; `foundation.ts:9,95-107,413,582-583`; `lifecycle-chains.ts:359-411`; `registry-livestock-followups.ts:92-760`; `registry-apiary-harvest.ts:221-222,253-281,310-312`; `invariants-livestock.ts:380`; `registry-livestock-sales.ts:224-281`; `market-sale-paths.ts:110-189`; `logistics.ts:756-763`. Runtime dispatcher probe unavailable (see folder README).
