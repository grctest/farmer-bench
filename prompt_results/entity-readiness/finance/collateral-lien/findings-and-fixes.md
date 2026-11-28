# Findings and fixes — collateral and lien

Severity: **Critical** (core-loop blocker / state corruption / mint / harness crash), **High** (advertised capability dead, materially misleading, exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Prior LIEN-01 is NOW-FIXED: the JSON-driven `TOOL_ARG_KEYS_BY_NAME` already admits the handler-read aliases on canonical finance tools. Three residual findings re-derived on 2026-11-28.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| LIEN-01 | Medium | source-verified | NOW-FIXED | Provider schemas now admit canonical pledge/release/lender aliases |
| LIEN-02 | Low | source-verified | open | `whatIf` lender readout publishes caller-influenced `rateBps` |
| LIEN-03 | Low (informational) | source-verified | open | Sale-outlet enumeration: 18 guarded calls across 17 files |
| LIEN-04 | Low | source-verified | open | Alias tool names and `pay_off_lien` absent from fallback arg map |

## Finding detail
### LIEN-01 — NOW-FIXED: canonical alias schema parity

**Severity: Medium (prior). Status: NOW-FIXED. Class: source-verified.**

The prior finding claimed `TOOL_ARG_KEYS_BY_NAME` had entries only for `refinance_loan`, `request_credit`, `file_lender_package` and `enroll_insurance`, so `pledge_collateral`/`release_lien`/`get_lender_status` lacked `loanId`/`loan_id`/`rating`/`guaranteePct`. Current source disproves this: `input-schema-fallbacks.ts:226-254` spreads `...raw.tools` (the committed JSON) first, and that JSON has entries for all three canonical tools with exactly those aliases. The canonical handler-read keys are therefore expressible. **Remove the prior finding as resolved**; the residual alias-tool gap is tracked as LIEN-04.

- **Exact fix**: none required for canonical tools.
- **Positive regression**: exported schemas for `pledge_collateral`/`release_lien`/`get_lender_status` contain their handler-read aliases.
- **Negative regression**: an unknown key such as `forgedRate` remains rejected.
### LIEN-02 — `whatIf` lender readout publishes caller-influenced `rateBps`

**Severity: Low. Status: open. Class: source-verified.**

`finance.ts:1087-1094` lets a caller set `rating` under `whatIf`; `:1186-1190` publishes top-level `rateBps = creditRateBps('operating_line', rating, DEFAULT_PRIME_PCT)` with only `whatIf:true` (`:1173`) to distinguish it from live terms. Persisted fields at `:1156-1163` mitigate but do not remove the ambiguity.

- **Exact fix**: compute top-level `rateBps` from the persisted rating; move caller-derived values under `data.hypothetical = {rating, guaranteePct, rateBps}`.
- **Positive regression**: `whatIf:true, rating:'A'` yields `hypothetical.rateBps` for A and a top-level `rateBps` from the persisted rating.
- **Negative regression**: `whatIf:false` ignores caller rating and matches `creditRatingFromApplications`.
### LIEN-03 — Sale-outlet enumeration (informational)

**Severity: Low. Status: open (informational). Class: source-verified.**

Current grep yields **18** `lienSaleGuard(` occurrences across 17 files (up from the prior 16): `lender.ts`, `market-system.ts`, `perennial-blocks.ts`, `transaction-friction.ts` and 14 registries. `SALE_REQUIRES_LIEN_RELEASE` is registered at `tools/tool-codes.ts:398`. No sale outlet reading a pledgeable machine/structure/lot id was found without the guard; livestock is not pledgeable by `finance-credit.ts` resolution.

- **Exact fix**: none; if livestock collateral becomes pledgeable, add the guard at its sale handler.
- **Positive regression**: pledge a lot and assert every enumerated outlet returns `SALE_REQUIRES_LIEN_RELEASE`.
- **Negative regression**: after payoff + release, each outlet settles normally.
### LIEN-04 — Alias tool names absent from fallback arg map

**Severity: Low. Status: open. Class: source-verified.**

`record_collateral_pledge` and `record_lien_release` are registered (`finance-credit.ts:1165-1188`) and forward raw args via `creditAliasInvoke:83` to `pledge_collateral`/`release_lien`. Their own tool names are absent from `TOOL_ARG_KEYS_BY_NAME`, so provider-facing schemas built with `fallbackArgKeysFor(name)` (`registry.ts:260`) expose only COMMON keys + `action`; an agent cannot express `collateralId`/`loanId` on the alias tool even though the forwarded handler reads them. `pay_off_lien` is likewise absent.

- **Exact fix**: add the three alias tool names to the JSON `tools` map (or wrap with `schemaWithExtraArgs`) mirroring the canonical key sets.
- **Positive regression**: dispatch `record_collateral_pledge {collateral_id, loan_id}` and assert the pledge marker is recorded.
- **Negative regression**: an unknown key is still rejected with `VALIDATION_ERROR`.
