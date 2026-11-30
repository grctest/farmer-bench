# Findings and fixes — Beekeeper pollination contract (re-run 2026-11-28)

**Verdict: Partially functional.** Offers, acceptance, colony seams and Night settlement are live; no fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer rather than `bees.ts`.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Severity: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding |
|---|---|---|---|
| H-1 | High | OPEN | No fee is charged at acceptance; the contract is a record until Night settlement |
| H-2 | Medium | OPEN | Settlement-risk strings are recorded but do not gate the payable fee |
| L-1 | Low | OPEN | Prompt cites `bees.ts#pollinationOffers`, but the live generator is private to the tool layer |

## Findings in detail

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

## Now-fixed items (claimed gaps that no longer reproduce)

No stale finding was resolved: every previously reported gap still reproduces in the current source and is carried forward above.
