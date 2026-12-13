# Stage 8 - Failure modes and recovery

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

| Failure | Behaviour | Specific? | Non-destructive? | Recoverable? |
| --- | --- | --- | --- | --- |
| Insufficient cash for payoff | `INSUFFICIENT_FUNDS` with `requiredCents`, `shortfallCents`, `borrow_operating_line` | Yes | Yes: before posting | Yes |
| Ineligible collateral | `INELIGIBLE_COLLATERAL` with `record_warehouse_receipt` | Yes | Yes | Yes |
| Unknown collateral | `UNKNOWN_COLLATERAL` naming machine/structure/lot | Yes | Yes | Choose a real asset |
| Release without pledge | `NOT_PLEDGED` with `pledge_collateral` | Yes | Yes | Pledge first |
| Release without payoff | `PAYOFF_REQUIRED` with `pay_off_lien` | Yes | Yes | Pay off first |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with the next tool; some outlets also mark a covenant breach | Yes | Mostly: no inventory/cash moves at the guarded sites | Yes via release, but the marker persists |
| Covenant breach | waiver fee, step-up, cure deadline, default if uncured | Yes | Yes: persisted, no throw | Partial: default path is terminal |
| Caller-forged collateral value | `collateralValueCents` is ignored and echoed | Yes | Yes | n/a |
| Caller-forged lender rate | `get_lender_status` ignores rate args outside `whatIf`; inside `whatIf` the guarantee rate is caller-influenced but labelled hypothetical | Yes | Yes (read-only) | n/a |
| Duplicate pledge/release | idempotent marker writers | Yes | Yes | n/a |
| Bypass sale of pledged lot | Succeeds at the unguarded outlets (LIEN-05) | - | No: collateral is gone | Only through release before the sale |

## Recovery notes

- The blocked-sale path does not consume the lot at guarded outlets; the agent can pay off,
  release and retry.
- At the unguarded outlets there is no refusal to recover from; the release marker is never
  consulted.
- A covenant default is remembered and terminates the line; the appeal machinery is on the
  contract-default side, not the covenant side.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Refusal codes are specific | `finance-credit.ts`; `lender.ts` | source-verified |
| Pledge/release are idempotent | marker writers | source-verified |
| Bypass outlets succeed | `sellSpotLot` callers without guard | source-verified |

## Verdict

Partially functional: individual refusals are specific and non-destructive, but the bypass outlets have no refusal to recover from.
