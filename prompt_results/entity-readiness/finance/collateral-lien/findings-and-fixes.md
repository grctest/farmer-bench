# Findings and fixes — collateral and lien

Severity: Critical = core-loop blocker/state corruption/mint/harness crash; High = advertised capability dead/materially misleading/exploitable; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.

Verdict: **Partially functional** (technical partial; economics not evidenced). Re-derived 2026-11-28.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| LIEN-01 | Medium | source-verified | **NOW-FIXED** | Canonical pledge/release/lender schemas admit handler-read aliases |
| LIEN-02 | Low | source-verified | open | `whatIf` lender readout publishes caller-influenced `rateBps` |
| LIEN-03 | Low (informational) | source-verified | open | Sale-outlet enumeration recounted: 17 guarded calls / 15 files |
| LIEN-04 | Low | source-verified | open | Alias tool names absent from fallback arg map |

## Finding detail

### LIEN-01 — NOW-FIXED: canonical alias schema parity
The prior finding claimed the fallback map lacked handler-read aliases on `pledge_collateral`/`release_lien`/`get_lender_status`. Current source disproves this: `input-schema-fallbacks.ts:226-254` spreads `...raw.tools` (the committed JSON), whose entries for all three canonical tools include `loanId`/`loan_id`, `rating`, `guaranteePct`, `collateralId` and the deadline labels. **source-verified. Remove as resolved.**
- Exact fix: none required for canonical tools.
- Positive regression: exported schemas contain their handler-read aliases.
- Negative regression: an unknown key such as `forgedRate` remains rejected.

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

## Now-fixed / resolved items (verified against current source)
**LIEN-01** is resolved: canonical tools now admit their handler-read aliases. LIEN-02/03/04 reproduce (LIEN-03 recounted).

## Verified present (no finding)
Published covenant constants/thresholds/check day, shared guard code, idempotent pledge, payoff-gated release, 17 guarded outlets, balanced ledger and NAV — all **source-verified**.
