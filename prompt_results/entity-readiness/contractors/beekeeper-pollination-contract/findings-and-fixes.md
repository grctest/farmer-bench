# Findings and fixes — Beekeeper and the pollination contract

All findings below were re-derived from current `src/` on this re-run. Evidence labels: **source-verified** (read directly from current source), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No dispatcher probe was run and no runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 10 | No fee is charged at acceptance; the contract is only a record until a Night settlement pass |
| H-2 | Medium | 2, 4, 7, 10 | Settlement-risk strings are recorded but do not gate the payable fee |
| L-1 | Low | 1 | Prompt cites bees.ts#pollinationOffers, but the live generator is private to the tool layer |

## H-1 — No fee is charged at acceptance; the contract is only a record until a Night settlement pass (High)

**Evidence (source-verified).** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` accept branch (:316-470) appends the contract and colony seams but contains no `postLedgerEntry`. The only posting is in `src/farmbench/engine/bees.ts#createApiarySystem` (bees.ts:1434,1592) gated on accepted status and the contract day window. An agent that accepts and inspects before Night sees no debit.

**Fix (exact file/symbol).** Post a once-only booking deposit in `registry-apiary-contracts.ts#manageApiaryContracts` with a `feePosted` marker consumed by `bees.ts#createApiarySystem`, or state explicitly in the tool description and `lat.md/livestock.md#Apiary` that the fee is a Night event and expose `settlementDueDay` on the offer/contract result.

**Positive regression scenario.** Accepting posts one booked fee exactly once and Night settlement posts the remaining balance without a second charge; assertApiaryContracts still recomputes the settled amount.

**Negative regression scenario.** A cancelled contract before Night posts no fee; a settled contract cannot be charged again on the next tick or year boundary.

## H-2 — Settlement-risk strings are recorded but do not gate the payable fee (Medium)

**Evidence (source-verified).** `registry-apiary-contracts.ts#pollinationOffers` publishes settlementRisk values 'crop in bloom', 'projected bloom', 'calendar bloom fallback' and 'nectar season fallback'. At settlement `bees.ts#createApiarySystem:1548-1580` only computes `riskMismatch` and appends it to `settlementNote`; `settlementCents` uses the same fee factor regardless of the string.

**Fix (exact file/symbol).** In `bees.ts#createApiarySystem`, turn `riskMismatch` into a priced dock (e.g. booking-fee share when a calendar fallback delivered no bloom) or derive `settlementRisk` from the delivery basis at settlement and persist the derived value.

**Positive regression scenario.** A calendar-fallback offer with no flowering overlap pays only the booking fee while a 'crop in bloom' offer with delivered colonies pays the full factored fee.

**Negative regression scenario.** A correct 'crop in bloom' offer with verified delivered colonies is not docked; a mismatch note remains auditable.

## L-1 — Prompt cites bees.ts#pollinationOffers, but the live generator is private to the tool layer (Low)

**Evidence (source-verified).** repo-wide search finds `pollinationOffers` only in `src/farmbench/tools/livestock/registry-apiary-contracts.ts` (private); `bees.ts` exports `activePollinationContractColonyIds` (:635) and `rentedHivesForField` (:689) but no offer generator.

**Fix (exact file/symbol).** Move `pollinationOffers` to `src/farmbench/engine/bees.ts` as an exported engine authority imported by the apiary-contract registry, or update `lat.md/livestock.md#Apiary` and the audit prompt to cite the tool-layer owner.

**Positive regression scenario.** Engine callers derive the same offers from state and catalog; tool and engine share one offer-id/fee function.

**Negative regression scenario.** No duplicate generator is introduced and existing POLL- offer IDs remain stable for replay.

## Now-fixed items (stale findings resolved in current source)

No stale finding was resolved: every previously reported gap remains present in the current source and is carried forward above.
