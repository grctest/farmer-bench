# Findings and fixes — Beekeeper pollination contract

All findings below are **source-verified** against the current `src/` tree;
arithmetic implications are labeled **source-derived**. No runtime success is
claimed, and no dispatcher probe was executed. Severity: Critical (core-loop
blocker/state corruption/harness crash/money mint), High (advertised capability
dead/materially misleading/economically exploitable/major compliance gap),
Medium (partial mechanic/hidden state/material agent friction), Low (localized
schema/document/helper drift).

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 10 | No fee is charged at acceptance; the contract is only a record until a Night settlement pass |
| H-2 | Medium | 2, 4, 7, 10 | Settlement-risk strings are recorded but do not gate the payable fee |
| L-1 | Low | 1 | Prompt cites `src/farmbench/engine/bees.ts#pollinationOffers`, but the live function is private to the tool layer |

## H-1 — No fee is charged at acceptance; the contract is only a record until a Night settlement pass (High)

**Evidence (source-verified).** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` accept branch (lines 316-470) appends a contract and seams but never calls `postLedgerEntry`. The only posting is in `src/farmbench/engine/bees.ts#createApiarySystem` (lines 1591-1609), gated on `status === 'accepted'` and contract day window (`bees.ts:1453-1460`). An agent that accepts and inspects before Night sees no debit even though a service was booked.

**Fix (exact file/symbol).** Either post a once-only booking deposit in `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` with a `feePosted` marker consumed by `createApiarySystem`, or state explicitly in the tool description and `lat.md/livestock.md#Apiary` that the fee is a Night settlement event and expose `settlementDueDay` on the offer/contract result.

**Positive regression scenario.** Accepting a contract posts one booked fee exactly once and Night settlement posts the remaining balance without a second charge; `assertApiaryContracts` still recomputes the settled amount.

**Negative regression scenario.** A cancelled contract before Night posts no fee; a settled contract cannot be charged again on the next tick or year boundary.

## H-2 — Settlement-risk strings are recorded but do not gate the payable fee (Medium)

**Evidence (source-verified).** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` publishes `settlementRisk` values 'crop in bloom', 'projected bloom ...', 'calendar bloom fallback' and 'nectar season fallback' (lines 132-137, 211-213). At settlement `src/farmbench/engine/bees.ts#createApiarySystem` only computes `riskMismatch` and appends it to `settlementNote` (lines 1533-1580); `settlementCents` uses the same fee factor regardless of the string.

**Fix (exact file/symbol).** In `src/farmbench/engine/bees.ts#createApiarySystem`, turn `riskMismatch` into a priced dock (e.g. apply the booking-fee share when the offered risk is a calendar fallback but no real bloom was delivered) or derive `settlementRisk` from the delivery basis at settlement and persist the derived value.

**Positive regression scenario.** A calendar-fallback offer with no flowering overlap pays only the 25% booking fee while a 'crop in bloom' offer with delivered colonies pays the full factored fee.

**Negative regression scenario.** A correct 'crop in bloom' offer with verified delivered colonies is not docked; a mismatch note remains auditable on the settled contract.

## L-1 — Prompt cites `src/farmbench/engine/bees.ts#pollinationOffers`, but the live function is private to the tool layer (Low)

**Evidence (source-verified).** Repo-wide search finds `pollinationOffers` only at `src/farmbench/tools/livestock/registry-apiary-contracts.ts:67` (private `function pollinationOffers`) and its call sites at `:244` and `:321`. `src/farmbench/engine/bees.ts` exports `activePollinationContractColonyIds` (`:635`) and `rentedHivesForField` (`:686`) but no offer generator.

**Fix (exact file/symbol).** Move `pollinationOffers` to `src/farmbench/engine/bees.ts` as an exported engine authority and import it from the apiary-contract registry, or update `lat.md/livestock.md#Apiary` and the audit prompt to cite the tool-layer owner.

**Positive regression scenario.** Engine callers can derive the same offers from state and catalog; tool and engine share one offer-id/fee function.

**Negative regression scenario.** No duplicate offer generator is introduced and existing POLL- offer IDs remain stable for replay.

## Absent or stale symbols noted

- `src/farmbench/engine/bees.ts#pollinationOffers` does not exist; the live generator is private in `tools/livestock/registry-apiary-contracts.ts#pollinationOffers`.
- `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY#calibratedPollinationFeeCentsPerHive` exists and returns 7,750c at band midpoint.
- `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` exists but governs honey buyer capacity, not pollination pricing.
- `manageApiaryContracts` is a handler, not a separate registered tool; `manage_bees` is the single registration.
