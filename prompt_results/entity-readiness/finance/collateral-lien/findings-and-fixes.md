# Collateral and lien - findings and fixes

Counts: **Critical 0, High 0, Medium 2, Low 2.** Source-verified against current `src/`. Runtime not re-probed.

---

## LIEN-A1 - Blocked-sale notice points at `release_lien`, but payoff is required first

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/lender.ts:824` (guard enabling tool `pay_off_lien`); `src/farmbench/engine/observe-alerts.ts:3281` (`SALE_REQUIRES_LIEN_RELEASE: 'release_lien'`); `src/farmbench/tools/registry/finance-credit.ts:889-898` (`release_lien` returns `PAYOFF_REQUIRED` with `pay_off_lien`).
- **Why it matters:** The agent is told to use a tool that will refuse until it performs a different, undiscoverable step. This is material agent friction on the central lien loop.
- **Exact fix:** Map `SALE_REQUIRES_LIEN_RELEASE` to `pay_off_lien` (or a read tool that reports both steps). Ensure every sale outlet that overrides the guard's enabling tool also uses `pay_off_lien` until `hasLienPayoff` is true, then `release_lien`.
- **Positive regression:** Pledge a lot, attempt a sale; assert the notice names `pay_off_lien`; pay off and release; assert the sale then succeeds.
- **Negative regression:** Attempt `release_lien` without payoff; assert `PAYOFF_REQUIRED` and no release marker is written.

---

## LIEN-A2 - `whatIf` lender readout echoes caller rate inputs as top-level fields

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/finance.ts:1326-1336` (caller `rating`, `guaranteePct`, `baseRateBps`), `:1355-1364` (`lenderReadoutExtras`), `engine/lender.ts:1300-1315` (extras priced from those inputs).
- **Why it matters:** A caller can make the readout show a favourable rate/guarantee that is not recorded. The response is marked hypothetical overall, but individual top-level fields are not labelled, so downstream consumers may treat them as real.
- **Exact fix:** Keep hypothetical values under a single `whatIfInputs` object and leave top-level `rateBps`/`guarantee` populated only from persisted state; or ignore caller `rating`/`baseRateBps`/`guaranteePct` entirely and require a separate simulation tool.
- **Positive regression:** Call with `whatIf: true, baseRateBps: 1`; assert top-level rate equals the persisted rate and the hypothetical value appears only in the labelled hypothetical block.
- **Negative regression:** Without `whatIf`, the readout must be identical to the recorded section.

---

## LIEN-L1 - Alias tools lack fallback argument keys

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/finance-credit.ts:1336-1359`; `src/farmbench/tools/input-schema-fallbacks.ts` contains no `record_collateral_pledge` or `record_lien_release` entries.
- **Why it matters:** Aliases accept fewer key spellings than their canonical handlers, so `collateral_id`/`loan_id` may be rejected on the alias even though the handler reads them.
- **Exact fix:** Add `record_collateral_pledge: ['collateralId', 'collateral_id', 'loanId', 'loan_id']` and `record_lien_release: ['collateralId', 'collateral_id', 'loanId', 'loan_id']`.
- **Positive regression:** Call the alias with snake_case keys; assert it reaches the same handler result as the canonical tool.
- **Negative regression:** An unknown key is still rejected/ignored as before.

---

## LIEN-L2 - Sale-outlet count drift in the prompt

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `rg 'lienSaleGuard\('` finds 17 direct production call sites plus `fishLienSaleGuard` at `src/farmbench/tools/registry/crop-animal-expansion.ts:674`; the prompt says "16 sale call sites" / "17 guarded".
- **Why it matters:** Enumeration is informational; a wrong count can hide a newly added outlet from a future auditor.
- **Exact fix:** Record the enumeration in `lat.md` with file:line and update it when outlets are added.
- **Positive regression:** A test enumerating guard call sites matches the documented list.
- **Negative regression:** No unguarded outlet is introduced.
