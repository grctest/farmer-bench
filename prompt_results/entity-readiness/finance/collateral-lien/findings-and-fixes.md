# Findings and fixes — Collateral and lien (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Canonical alias schema parity fixed; pledge/lien gates widely wired; state-recorded receipts gate stored-lot collateral. Economic result: No entity economics evidence; the `whatIf` readout still publishes a caller-influenced `rateBps`.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`.

## Open findings

### LIEN-02 — `whatIf` lender readout publishes caller-influenced `rateBps`
`tools/registry/finance.ts:1096-1102` lets a caller set `rating` under `whatIf`; `:1219` publishes top-level `rateBps = creditRateBps('operating_line', rating, DEFAULT_PRIME_PCT)` with only `whatIf:true` (`:1173`) to distinguish it. Persisted fields (`:1156-1163`) mitigate but do not remove the ambiguity. **source-verified.**
- Exact fix: compute top-level `rateBps` from the persisted rating; move caller-derived values under `data.hypothetical = {rating, guaranteePct, rateBps}`.
- Positive regression: `whatIf:true, rating:'A'` yields `hypothetical.rateBps` for A and a top-level `rateBps` from persisted rating.
- Negative regression: `whatIf:false` ignores caller rating and matches `creditRatingFromApplications`.

### LIEN-03 — Sale-outlet enumeration (informational)
Current grep yields **17** `lienSaleGuard(` call sites across 15 files (definition excluded): `lender.ts`, `market-system.ts`, `perennial-blocks.ts` plus 12 registries. `SALE_REQUIRES_LIEN_RELEASE` is registered at `tools/tool-codes.ts:398`. No sale outlet reading a pledgeable machine/structure/lot id was found without the guard. **source-verified.**
- Exact fix: none; if livestock collateral becomes pledgeable via `resolveCollateralValueCents`, add the guard at its sale handler.
- Positive regression: pledge a lot and assert every enumerated outlet returns `SALE_REQUIRES_LIEN_RELEASE`.
- Negative regression: after payoff + release, each outlet settles normally.

### LIEN-04 — Alias tool names absent from fallback arg map
`record_collateral_pledge` and `record_lien_release` are registered (`finance-credit.ts:1183-1201`) and forward raw args via `creditAliasInvoke:83` to the canonical handlers. Their tool names are absent from the JSON `tools` map, so provider schemas built with `fallbackArgKeysFor(name)` expose only COMMON keys + `action`; an agent cannot express `collateralId`/`loanId` on the alias tool. `pay_off_lien` is likewise absent. **source-verified.**
- Exact fix: add the three alias tool names to the JSON `tools` map (or wrap with `schemaWithExtraArgs`) mirroring canonical key sets.
- Positive regression: dispatch `record_collateral_pledge {collateral_id, loan_id}` and assert the pledge marker is recorded.
- Negative regression: an unknown key is still rejected with `VALIDATION_ERROR`.


## Resolved since the prior audit

**LIEN-01** is resolved: canonical tools now admit their handler-read aliases. LIEN-02/03/04 reproduce (LIEN-03 recounted).


- **Resolved:** LIEN-01 — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit their handler aliases. Evidence: **source-verified**.
- **Resolved:** `lender.ts#hasWarehouseReceipt` and `#warehouseReceiptKey` now gate stored-lot collateral. Evidence: **source-verified**.
- **LIEN-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)
Published covenant constants/thresholds/check day, shared guard code, idempotent pledge, payoff-gated release, 17 guarded outlets, balanced ledger and NAV — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
