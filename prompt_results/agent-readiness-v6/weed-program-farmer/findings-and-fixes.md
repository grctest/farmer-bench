# Findings and fixes - weed program

## WEED-01 - Low - Two competing identities for a weed-pass charge; the new one is uncalled

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts#weedChargeMemo` / `#WEED_CHARGE_MEMO_MARKER` / `#ledgerRecordsWeedCharge` (`application-constraints.ts:1598-1611`) versus the live `src/farmbench/engine/agronomy.ts#weedChargeOrderTag` / `#ledgerRecordsWeedOrder` (`agronomy.ts:737-749`).
- **Why:** the exported memo-marker helpers have no caller (`grep` finds only their definitions); dedupe reads the structured `orderIds` tag. Two identities for the same charge invite a future caller to check the wrong one, which is exactly the class of bug M-41-1 described.
- **Fix:** delete the unused helper trio, or make `ledgerRecordsWeedOrder` delegate to `ledgerRecordsWeedCharge` with one tag format and have `withWeedOrderTags` write it.
- **Positive regression:** after one weed pass, a second Night charges nothing and both helpers agree the order is recorded.
- **Negative regression:** a posting whose memo merely mentions the order id but carries no tag does not suppress the charge.

## WEED-02 - Low - Advisory seedbank projection disagrees with live completion math

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/soil.ts#projectWeedSeedbank` (`soil.ts:1273-1322`) using `#advanceWeedSeedbank`'s control branch (`:1249-1264`) versus `src/farmbench/engine/crop-operations.ts:1189-1205` and `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` (`:1079-1091`).
- **Why:** the projection assumes one escape (+0.06) and one control (-0.18) per season, while an actual pass reduces the seedbank multiplicatively (`×(1 - 0.5·efficacy)`) or applies the mechanical formula. At 0.5 the projection says 0.38 but a full pass leaves 0.25; at 0.1 it says 0.00 but a pass leaves 0.05. The alert is labelled advisory (`settlementInput: false`), but the number still drives planning.
- **Fix:** implement the projection with the completion functions, or relabel it as a fixed-assumption scenario rather than a forecast of actual passes.
- **Positive regression:** one clean herbicide pass in the projection reproduces the completion seedbank (0.5 → 0.25).
- **Negative regression:** a season with no passes grows the seedbank (no control branch).

## WEED-03 - Low - Implementation-map documents named by the prompt are absent

- **Evidence class:** source-verified (directory listing of `lat.md/`).
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist.
- **Fix:** restore the maps or point the prompts at the current documents.
- **Positive regression:** every `lat.md/...` path in the prompt resolves.
- **Negative regression:** removing a referenced map fails the prompt-lint check.

## Notes

- M-41-1 does not reproduce at current source: dedupe uses structured `orderIds` tags (`agronomy.ts:741-749`, `:786-788`), not memo substrings. No memo-based weed-order check remains.
- No Critical, High or Medium finding: the live dynamics, charges and gates are wired; the remaining issues are helper/model drift.
- All runtime behaviour is not re-probed.
