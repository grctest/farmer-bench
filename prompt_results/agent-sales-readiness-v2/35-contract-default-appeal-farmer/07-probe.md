# Probe

## Scope

Compare a default run with and without a successful appeal; is any cash or reputation restored?

## Probe setup

- Seed `1`, canonical opening. One deferred-pay contract on corn (`spot_elevator`, 100 bu, delivery day 10 morning, payment day 20, `receivableCents: 46000`) signed through `sign_marketing_contract`.
- Three parallel runs of the payment-day settlement:
  1. **Live flow** — no marker (probe `B4`).
  2. **Default, no appeal** — `buyerDefaultKey(contractId)` injected into `programsState.applications` (probe `D1`).
  3. **Default, granted appeal on day 21** (probe `F2`/`G1`), plus a denied appeal on day 22 for contrast.

## Results

| Path | Cash after payment | Blacklist | `defaults` | Reputation (`spot_elevator` record) | Standing (`getBuyerStanding`) |
|---|---|---|---|---|---|
| Live flow (no marker) | **+46,000** | `[]` | 0 | 50 (unchanged) | score 51, not blacklisted |
| Default, no appeal | **+23,000** (−23,000 haircut) | `["spot_elevator"]` | 1 | 25 | score 48, `blacklisted: true`, `blacklistCause: 'list'`, delivery standing 45 |
| Default + granted appeal (day 21) | **+23,000 − 25,000 fee = −2,000** | `[]` | 0 | 55 | score 53, not blacklisted, delivery standing 55 |
| Default + denied appeal (day 22) | 23,000 − 25,000 fee | `["spot_elevator"]` | 1 | 25 | score 43 (standing 45→40) |

## What the appeal restores

- **Cash: nothing.** The haircut (`23,000c`) is permanent. The appeal costs an extra `25,000c` regardless of outcome (probe `G1`: `cashDeltaVsPreAppeal: -25000`). This matches the published `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` — a granted appeal is not a clawback.
- **Blacklist and markers: cleared.** `blacklistedBuyers: []`, `markersLeft: []`, and re-signing returns `OK` (probe `G2`).
- **Reputation: restored and then some.** +30 points (`APPEAL_REPUTATION_RESTORATION_POINTS`) vs the −25 default hit ⇒ 50 → 25 → **55** (net +5 above the pre-default record, probe `G1`).
- **Delivery standing: +10** (45 → 55), a partial recovery of the −25 default hit.

## Findings

### F-04 (High) — the "successful appeal" is a day-dependent coin flip

The same appeal is granted on day 21 and denied on day 22 (probe `F2`, `reviewDraw` 0.2278 vs 0.6573), each costing 25,000c. There is nothing the agent can do with evidence to change the odds; the only lever is retrying on another day/phase/buyer.

### F-06 (Medium) — appeal over-restores reputation

The −25 default hit and the +30 restoration leave the buyer 5 points better than before the default (probe `G1`: 50 → 25 → 55). Two defaults-and-appeals in sequence would ratchet reputation upward.

### F-01 (Critical) — the "default run" itself requires injected state

Without the crafted `buyerDefaultKey(contractId)` the payment day pays 100% of the receivable (probe `B4`), the blacklist is empty, and the appeal tool returns `VALIDATION_ERROR` `"buyer is not blacklisted"`. The comparison in this probe is therefore between an injected-default world and a live world.

## Status

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Outcome: **no cash restoration** on a granted appeal (by design, recovery 0); blacklist/markers clear and reputation/standing are restored (over-restored); but the default that the appeal responds to cannot be produced by any public tool call.
