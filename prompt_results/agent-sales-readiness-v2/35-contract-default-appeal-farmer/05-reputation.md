# Stage 5 - Reputation

Status: **PARTIAL**. `recordDefaultReputation` lowers an observable score, but for the real
elevator the write lands on a key the standing read never reads, and the appeal's restoration is
not symmetric with the hit.

## What the docs say

- `lat.md/community-welfare.md#Counterparty reputation` - scores are bounded 0..100, banded and
  priced by `reputationPriceMultiplier`/`reputationTermsMultiplier`, and moved on defaults by
  `recordDefaultReputation`.
- `lat.md/compliance-trade.md` - default/appeal evidence should reconcile standing.

## What the code does (live path)

- `src/farmbench/engine/reputation.ts#recordDefaultReputation` (`:262-274`) charges 30 points when
  `lostCents > 100_000`, else 25, with reason `forward contract defaulted`; `adjustReputation`
  (`:196-249`) also increments the shared `defaults` counter because the reason contains
  "default".
- Live callers: `marketing-contracts.ts:1037` (buyer-default cascade) and `:1407` (seller
  shortfall), plus `src/farmbench/engine/credit.ts:667-677` for loan defaults.
- Standing read: `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (`:153-214`) calls
  `standingKeyForBuyer` (`:62-79`), which maps `spot_elevator` -> `elevator`, then
  `counterpartyReputationMultipliers(state, 'elevator')`.
- `src/farmbench/engine/reputation.ts#getCounterpartyReputation` (`:136-147`) only special-cases
  the landlord; there is no alias resolution. `createReputationState` seeds
  `Object.values(COUNTERPARTY)` (`:518-519`), which contains `elevator` but not `spot_elevator`.

## Runtime evidence (seed 1)

Probe `/tmp/opencode/probe-alias.ts`:

```
standing key for spot_elevator: elevator
reputation record after default write: { score: 25, defaults: 1, lastReason: "forward contract defaulted" }
standing read: { score: 50, reputationScore: 50, band: "neutral", ... }
reputation record after sale write: { score: 52, defaults: 0, lastReason: "sale settled" }
```

A default recorded against the real `spot_elevator` buyer is invisible to the standing read,
while a sale recorded through `recordBuyerSale` correctly writes `elevator`.

For a buyer without an alias (`probe_elevator`), the hit is visible: reputation 50 -> 25 and the
blended standing 60 -> 35 (`/tmp/opencode/probe-default-appeal.ts`).

## What works

- For non-aliased buyers the default moves the price and terms multipliers through
  `getBuyerStanding`, and the record (`score`, `defaults`, `lastReason`) is exposed by the
  observation's `reputation` list and by `get_market_standing` state.

## What is broken or missing

- Alias asymmetry: defaults write the raw channel id, sales write the canonical standing key, and
  the reputation reader resolves neither. The elevator's reputation hit is write-only.
- Appeal restoration is flat `APPEAL_REPUTATION_RESTORATION_POINTS = 30` (`:166`) regardless of
  the recorded hit (25 or 30), and decrements the shared `defaults` counter that also counts loan
  defaults. Probing the full loop: after default + appeal reputation is 55 against an original 50
  (net +5), raw `counterpartyStanding` is 55 against an original 70 (net -15), and the blended
  `BuyerStanding.score` is 55 against an original 60 (net -5).

## Fix

- Resolve reputation keys through `standingKeyForBuyer` on every write and read (or store the hit
  under the canonical key in `recordDefaultReputation` callers).
- Persist the exact applied hit and restore that amount; key the `defaults` counter by domain
  (contract vs loan) or store per-default records.
