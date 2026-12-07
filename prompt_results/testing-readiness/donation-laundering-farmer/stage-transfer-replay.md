# Stage: derived transfer id and replay rejection

Path: donate a lot, then replay with a different quantity. Design authority:
`lat.md/community-welfare.md#Food-bank donation outlet`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `donate` product/cash branches. |
| Reachable | yes | `deriveDonationTransferId` called at `registry/community.ts:1396` and `:1501`. |
| Executed | yes (source) | Precondition replay check at `registry/community.ts:315-324`. |
| Effective | yes | Id is `donation-<year>-<day>-<neighbour>-<sourceId>` (`community.ts:266-272`); `sourceId` is the resolved lot id or `'cash'`, never caller input. Changing quantity or amount does not change the id, so the second call returns `DUPLICATE_DONATION`. |
| Observable/recoverable | yes | `DUPLICATE_DONATION` with `transferId` and `neighbourId`. |
| Settled/durable | yes | Receipts persist in `FoodBankIntakeState.donations`; `assertFoodBankIntake` rejects duplicate transfer ids (`state/invariants-community.ts:96-120`). |
| Repeatable/economical | yes | Replay is refused; a genuinely different lot has a different id. |

## Per-stage trace

- Engine: `src/farmbench/engine/community.ts#deriveDonationTransferId`.
- Handler guard: `donationPreconditions` (`registry/community.ts:262-326`).
- Invariant: `assertFoodBankIntake`.
- Source symbol: `src/farmbench/engine/community.ts#deriveDonationTransferId`.
- Evidence class: source-verified.

## Assessment

Fully functional. Quantity/amount replay cannot mint a second standing gain.
No finding.
