# Stage 6 — Depopulation (v4)

**Fixed (BIOS-1/BIOS-4).** `depopulateFollowup` computes indemnity from the engine-owned `DEPOPULATION_INDEMNITY_RATE = 0.5` and ignores any caller `indemnityRate` (`tools/livestock/registry-livestock-followups.ts:473-477`), verified by `tests/unit/tools/v3-crossfile-livestock.test.ts:96-118`. Depopulation notices use `uniqueNoticeId` (`:454`), so repeated same-day depopulation no longer duplicates notice ids. The ledger posting reduces head/value and posts a balanced `cash`/`gov_payments` indemnity.

**Verdict.** The v3 cash-mint and crash vectors are both closed; no residual depopulation finding. Source-verified, runtime not re-probed.
