# Standing persistence

## Scope

`buyerDefaultKey` must survive a re-sign attempt and a phase boundary.

## Relevant docs

- `lat.md/marketing-channels.md#Forward contracts and collections` — buyer-default marker, blacklist, appeal.
- `lat.md/enterprise-economics.md#Options and negotiation` — counterparty standing and reprice.
- `lat.md/finance.md#Credit and debt` — default consequences.

## Source anchors

- `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` (line 150) — `buyer_default:<contractId>`.
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (lines 1020-1024, 1075-1180) — reads marker, sets blacklist/standing/reputation.
- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (lines 526-539) — sign-time blacklist gate.
- `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (line 208) — canonical block (`BUYER_SUSPENDED`), used by other sale outlets.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (lines 1615-1628) — unknown result code → `HARNESS_ERROR`.
- `src/farmbench/tools/tool-codes.ts` (line 503) — `BUYER_SUSPENDED` is registered; `BUYER_BLACKLISTED` is not.

## Observed behaviour (seed 1)

### With an injected buyer-default marker (same probe as 03)

- After settlement: `buyer_default:FWD-0-1-0001` remains in `programsState.applications`; `blacklistedBuyers: ['spot_elevator']`; `getBuyerStanding('spot_elevator')` → `blacklisted: true`, `blacklistCause: 'list'`, score `48`.
- New session at day 13 morning (reflection-bypassing state clock):
  - `get_market_standing {}` → `{ defaults: 1, blacklistedBuyers: ['spot_elevator'], counterpartyStanding: { spot_elevator: 45 } }`.
  - `sign_marketing_contract { buyer: 'spot_elevator', ... }` → **`HARNESS_ERROR`**:
    `"tool sign_marketing_contract returned unregistered result code BUYER_BLACKLISTED"`, `harness: true`, with a `result-code:sign_marketing_contract` harness error recorded. State hash unchanged (`64f496... → 64f496...`), marker and blacklist still present.
- After a further `end_phase` boundary: clock `day 13, afternoon`; marker present; `getBuyerStanding` still `blacklisted: true`, score `48`.

So the marker/blacklist/standing do persist across a re-sign attempt and a phase boundary. However the re-sign attempt cannot be observed as a clean domain rejection because the handler's code is unregistered.

### Potential bypass: score-band blacklist

- State with `getBuyerStanding('spot_elevator')` → `score: 0`, `band: 'blacklisted'`, `blacklisted: true`, `blacklistCause: 'band'`.
- `sign_marketing_contract` still returned `OK` and created `FWD-0-1-0001` at `481` c/bu.
- `signForwardContract` checks only `marketSalePaths.blacklistedBuyers.includes(buyer)` (exact persisted list), not `buyerStandingBlock` — so a band-blacklisted buyer and a buyer blacklisted under an alias key are not blocked at signing.

### Seller walks away from delivery (no buyer default)

- Forward/min-price contract for `100 bu`, delivery day 5 morning, no corn inventory, no default marker:
  - Contract `status: 'defaulted'`, `shortfallQuantity: 100`, `settlementCents: -47500`; cash delta `-47500`.
  - Applications contains only `seller_shortfall:FWD-0-1-0001`; `buyer_default` absent.
  - `blacklistedBuyers: []`; `getBuyerStanding` score `50 → 50`; no standing hit.
  - Notice `CONTRACT_DEFAULT`: "Forward contract FWD-0-1-0001 short by 100 bu; buyback 47500c posted to payable BUYBACK-FWD-0-1-0001".
  - Re-sign with the same buyer immediately succeeded (`FWD-0-5-0002`).
- This matches the docs: seller shortfall is the farm's own failure and deliberately does not blacklist the buyer or write a buyer-default marker. The prompt's "walks away from delivery" therefore does not produce a buyer-default haircut.

## Rejection codes

- Blacklisted buyer at re-sign: dispatcher surfaces `HARNESS_ERROR` because `signForwardContract` returns unregistered `BUYER_BLACKLISTED` (the intent is a domain rejection; `BUYER_SUSPENDED` is the registered equivalent).
- Seller shortfall: no rejection; settlement succeeds with `CONTRACT_DEFAULT` notice, and a later re-sign returns `OK`.
- Band-blacklisted buyer: `OK` (bypass) — no rejection.

## Score effects

- Buyer default: haircut `2300` c; blacklist; `counterpartyStanding` `-25`; score `51 → 48`; `priceMultiplier` and `termsMultiplier` fall. A re-sign is blocked (as a harness error today).
- Seller shortfall: `-47500` c cash/NAV; buyer unaffected; re-sign allowed.
- Band-blacklisted buyer signing: full contract created despite `getBuyerStanding.blacklisted: true`.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **FAIL (partial)** — marker and blacklist persistence work, but a re-sign after a buyer default returns `HARNESS_ERROR`, the marker cannot be produced by public actions, and score-band/alias blacklists are not enforced at signing. See [findings-and-fixes.md](findings-and-fixes.md) F1-F3.


## Implementation update (2026-12-31)

**PASS** — `signForwardContract` now calls `buyerStandingBlock` so score-band and alias blacklists are enforced at signing, and `BUYER_BLACKLISTED` is a registered code in `tool-codes.ts` (no dispatcher `HARNESS_ERROR` or harness fault). The buyer-default marker is produced by deferred-pay settlement from persisted delivery standing, so it survives re-sign attempts and phase boundaries in a public workflow. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
