# Band enforcement

## Scope

`negotiatedSalePriceWithinBand` must accept only the documented 0.5×–2× engine-mark multiple range,
and an accepted out-of-band sale must be rejected before it can post cash.

## What the docs require

`lat.md/enterprise-economics.md#Options and negotiation` (line 45) fixes the accepted offer band at
0.5×–2× the engine mark. `lat.md/error-model.md#Tool result codes` (line 17) says handlers return
stable, specific codes from the registered union instead of generic faults.

## Source anchors

- `src/farmbench/engine/negotiation.ts#negotiatedSaleBand` (line 132) — min `floor(0.5×mark)`,
  max `ceil(2×mark)`, `null` for a non-positive mark.
- `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand` (line 148) — requires a safe
  positive integer and inclusivity at both bounds.
- `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool` (line 619) — applies
  the band at lines 773–797 before `sellSpotLot`; on failure it returns the session to `refused`
  with `note: 'out_of_band'` and publishes `enablingTool: 'reopen_negotiation'`.
- `src/farmbench/tools/tool-codes.ts` — `PRICE_OUT_OF_BAND` is registered (lines 376, 938) and in
  `DOMAIN_REJECTION_CODES`, but has zero emitters in `src/farmbench`.

## Runtime observations (`seed: '1'`, mark = `460`, band = `230–920`)

- **0.1× offer (`46`):** `make_negotiation_offer` returns `ACCEPTED` and the session becomes
  `accepted` (the bargaining engine accepts very low sale offers because it compares against the
  hidden reservation, not the settlement band).
  `settle_negotiated_sale` then returns `ok: false`, `code: VALIDATION_ERROR`, `status: rejected`,
  with `reason: 'agreed price is outside the published engine-mark band'`,
  `agreedPriceCents: 46`, `marketMarkCents: 460`, `enablingTool: 'reopen_negotiation'`.
  The session is demoted to `status: refused`, `note: out_of_band`.
  **Score effect:** cash unchanged, ledger posting count unchanged, NAV `22183700` before and after
  (no sale posted).
- **10× offer (`4600`):** `make_negotiation_offer` returns `COUNTERED` (`counterOfferCents: 453`),
  never `ACCEPTED`. A crafted accepted 10× session passed to `settle_negotiated_sale` is rejected
  with the same `VALIDATION_ERROR` and reason.
- **Boundary truth table for `negotiatedSalePriceWithinBand(460, price)`:**

  | Price | Within band |
  |---|---|
  | `0`, `-1`, `NaN` | `false` |
  | `225` (0.489×) | `false` |
  | `230` (0.5×) | `true` |
  | `460` (1×) | `true` |
  | `920` (2×) | `true` |
  | `925` (2.01×) | `false` |
  | `230.5` (non-integer) | `false` |

- **In-band control (0.5× = `230`):** offer `ACCEPTED`; settlement returns `OK`,
  `priceCents: 230`, `revenueCents: 2300`, cash delta `+2300`, session `note: 'settled'` — proving
  the gate accepts legitimate in-band sales.

## Rejection-code observation

The rejection is stable (`VALIDATION_ERROR`) and leaves state safe, but it is generic: the
registered, specific `PRICE_OUT_OF_BAND` code (already a domain-rejection code) is never emitted.
This is recorded as **F1 (Low)** in [findings-and-fixes.md](findings-and-fixes.md); it does not
weaken the gate.

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **Pass** — 0.5×–2× boundary enforcement is exact and out-of-band settlement is rejected
  before any cash, ledger or NAV movement.
