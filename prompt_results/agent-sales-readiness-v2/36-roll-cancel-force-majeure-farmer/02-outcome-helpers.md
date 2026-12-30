# 02 — Outcome helpers

**Question:** do `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` have live callers?

## Verdict

**Yes — all three are on live settlement paths. The suspected dead/advisory seam does not exist in the current tree.**

## Live-caller chains (source-verified)

| Helper | Live callers | Reference |
|---|---|---|
| `contractRollOutcome` | `roll_forward_contract` tool handler | `src/farmbench/engine/marketing-contracts.ts:1620` → `src/farmbench/tools/registry/advanced-systems.ts:1530` (inside `roll_forward_contract`, `advanced-systems.ts:1472`) |
| `contractCancelOutcome` | `cancel_forward_contract` tool handler | `marketing-contracts.ts:1686` → `advanced-systems.ts:1864` (inside `cancel_forward_contract`, `advanced-systems.ts:1825`) |
| `forceMajeureClaimStatus` | `claim_force_majeure` tool handler; `get_contract_terms`; `get_force_majeure`; `fileForceMajeureRecord` | `marketing-contracts.ts:1759` → `advanced-systems.ts:2032`; `quotes.ts:794`; `compliance.ts:847`; `marketing-contracts.ts:299` |

Every helper is exported and every caller reads the helper's result into either a state mutation or a cash posting:

- `contractRollOutcome`'s `feeCents` is posted to the ledger (marketing debit / cash credit) at `advanced-systems.ts:1556-1580`, and its `priceDeltaCents`/`newPriceCentsPerUnit` rewrite the contract (`advanced-systems.ts:1591-1606`).
- `contractCancelOutcome`'s `feeCents` and spread are split into two balanced ledger postings (`advanced-systems.ts:1893-1943`), and the contract is rewritten via `cancelledForwardTerms` (`advanced-systems.ts:1945`).
- `forceMajeureClaimStatus`'s `granted` gates relief: `CLAIM_DENIED` leaves the contract `open` (`advanced-systems.ts:2033-2045`), while a granted claim rewrites it via `relievedForwardTerms` (`advanced-systems.ts:2049-2055`).

The derived helper `forceMajeureReconciliationCents` (`marketing-contracts.ts:110`) is also live: it is called by `settleDueForwardContracts` (`marketing-contracts.ts:1191`) when a relieved contract reaches its delivery day, and posts the reconciliation debit (verified in [08-settlement-and-evidence.md](08-settlement-and-evidence.md)).

## What is broken or missing for an AI agent

1. **The roll helper is reachable only behind a schema defect.** Although `contractRollOutcome` runs correctly, the enclosing `roll_forward_contract` handler is blocked for a natural call because the generated provider schema requires `positionId`/`position` (`src/farmbench/tools/registry.ts:592`), which the handler never reads. See [04-roll.md](04-roll.md) and finding F-01.
2. **`contractCancelOutcome`'s in-band `cancelFeeCents` override is a total, not a per-bushel rate.** The helper compares the caller value to `cancelBand.minCentsPerBu * quantity` / `maxCentsPerBu * quantity` (`marketing-contracts.ts:1712-1720`), while the tool argument name reads like a per-bushel fee. Passing `cancelFeeCents: 10` on 100 bu is classified out-of-band and ignored (`runtime-probed`, `### 4b`).
3. **A dead positive-spread branch.** Because `contractCancelOutcome` floors the buyback at the contract price (`marketing-contracts.ts:1729-1732`), `netCents + feeCents` can never be positive, so the `spreadCents > 0` ledger branch in `cancel_forward_contract` (`advanced-systems.ts:1884-1896`) is unreachable.

## How to fix

- Fix the `roll_forward_contract` required-argument group (finding F-01); the helper itself needs no change.
- Document `cancelFeeCents` as a **total** in the tool schema (`advanced-systems.ts:1825`) or change the helper to take `feeCentsPerUnit` like the roll helper.
- Keep the unreachable branch or remove it; do not let it imply cancellation can pay cash.

## Evidence classes

- `source-verified`: the four caller sites and the helper bodies listed above.
- `runtime-probed`: `roll_forward_contract` (`### 3b`, `feeCents: 400`), `cancel_forward_contract` (`### 4`, `feeCents: 1250`), `claim_force_majeure` (`### 5a`, `### 5d`), reconciliation (`### 6`, `reconciliationCents: 1250`).
- `documented`: `lat.md/marketing-channels.md#Forward contracts and collections` ("contractRollOutcome and contractCancelOutcome ignore out-of-band fee overrides; the cancel buyback is floored at the contract price") and `lat.md/compliance-trade.md#Compliance and trade integrity`.
