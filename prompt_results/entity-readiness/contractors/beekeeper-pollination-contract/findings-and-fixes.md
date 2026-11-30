# Findings and fixes — Beekeeper pollination contract (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Offers, acceptance, colony seams and Night settlement re-verified live. Economic result: No profitability claim; the fee is not posted at acceptance.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`.

## Open findings

### H-1 — No fee is charged at acceptance; the contract is a record until Night settlement (High, OPEN)

**Evidence (source-verified).** `tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` accept branch (`:316-474`) appends the contract and apiary seams but contains no `postLedgerEntry`. The only posting is in `engine/bees.ts#createApiarySystem` (`:1613+`) gated on accepted status and the contract window. The accept result now exposes `settlementDueDay` (`:472`), mitigating disclosure but not the missing deposit.

**Fix (exact file/symbol).** Post a once-only booking fee in `manageApiaryContracts` with a `feePosted` marker consumed by `bees.ts#createApiarySystem`, or state explicitly in the tool description and `lat.md/livestock.md#Apiary` that the fee is a Night event.

**Positive regression scenario.** Accepting posts one booked fee exactly once and Night posts the balance without a second charge.

**Negative regression scenario.** A cancelled contract before Night posts no fee; a settled contract cannot be recharged.

### H-2 — Settlement-risk strings are recorded but do not gate the payable fee (Medium, OPEN)

**Evidence (source-verified).** `pollinationOffers` publishes settlementRisk values crop in bloom / projected bloom / calendar bloom fallback / nectar season fallback (`registry-apiary-contracts.ts:132,211`). At settlement `bees.ts:1536-1547` computes the fee from `feeDockShare × forageScale × coverage`; `riskMismatch` at `:1567-1599` only appends a `settlementNote`.

**Fix (exact file/symbol).** In `bees.ts#createApiarySystem`, turn `riskMismatch` into a priced dock or derive `settlementRisk` from the delivery basis at settlement and persist the derived value.

**Positive regression scenario.** A calendar-fallback offer with no bloom pays only the booking share while a crop-in-bloom offer pays the full factored fee.

**Negative regression scenario.** A correct crop-in-bloom offer with delivered colonies is not docked; the note stays auditable.

### L-1 — Prompt cites `bees.ts#pollinationOffers`, but the live generator is private to the tool layer (Low, OPEN)

**Evidence (source-verified).** Repo-wide search finds `pollinationOffers` only as a private function in `tools/livestock/registry-apiary-contracts.ts:67`; `bees.ts` exports `activePollinationContractColonyIds:640` and `rentedHivesForField:694` but no offer generator.

**Fix (exact file/symbol).** Move `pollinationOffers` to `engine/bees.ts` as an exported authority imported by the tool registry, or update `lat.md/livestock.md#Apiary` and the prompt to cite the tool-layer owner.

**Positive regression scenario.** Engine callers derive the same offers from state and catalog; tool and engine share one id/fee function.

**Negative regression scenario.** No duplicate generator is introduced and POLL- ids remain stable for replay.


## Resolved since the prior audit

No stale finding was resolved: every previously reported gap still reproduces in the current source and is carried forward above.



## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
