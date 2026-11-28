# Stage 5 — Residue holds (honey-humidity storage)

**Intent.** A residue hold must force processing/sale to pause before a lot can be sold (`lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary`).

**Source-verified [S].** `honeyTradeBlocked(state, 'honey_extracted')` (`registry-apiary-harvest.ts:36`) is consulted at harvest (`tools/livestock/apiary.ts:33`), in the sales path (`registry-livestock-sales.ts:420`, buyer gate `:877`) and cull/other paths (`registry-livestock.ts:2143`). Withdrawal state is exposed as `honeyWithdrawalUntilTick`/`honeyWithdrawalActive` in `get_apiary_quality` (`foundation.ts:648-651`). `forcedTreatmentCondemnsLot` (`operational-rule-helpers.ts:94`) marks supers-on lots unsaleable.

**Findings.** No open finding at this stage — holds are enforced across every sale path and confirmed live this run (previously reported as resolved; verified).
