# Gate 9 — Settled and durable

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Egg lot identity | `EGG-CHORE-${herdId}-${yearIndex}-${day}` (species-husbandry.ts:415); the lot is appended only when the id is absent (:416). |
| Duplicate guard | a second same-day collection is rejected `PRECONDITION_FAILED` (:347-352), so the lot cannot be double-created or units double-drawn. |
| Cash / ledger | chore cost posts `livestock` debit / `cash` credit through `postLedgerEntry` (poultry.ts:83-102 pattern). |
| Receivables / indemnity / evasion fine | `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` = 25000 (livestock-sale-gate.ts:88); indemnity not re-read. **Not verified** |
| NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` cited; not re-read. **Not verified** |
| Replay | cold-chain grade is monotone and notice ids are day-unique (:1046-1047), so replay is idempotent. **source-verified** |
| Evidence class | mixed as tabulated. |
