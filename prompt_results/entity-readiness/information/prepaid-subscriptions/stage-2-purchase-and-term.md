# Stage 2 — Purchase and term

## Scope

`createActiveSubscription` posts one cash expense, records a unique id and an
expiry day, and a duplicate purchase or stale feed fails safely.

## Outcome

**Source-verified functional.** `subscribe` charges one `professional_fees`
debit and one `cash` credit, increments owner hours, stores one
`ActiveSubscription` with an inclusive 365-day expiry, and refuses duplicates
or malformed/stale records without mutating state.

## Trace

| Gate | Evidence |
|---|---|
| Public tool / action | `subscribe` (`tools/registry/info-economy.ts:469`). `action=cancel_subscription|cancel` is the cancel branch; any other action falls through to purchase. |
| Schema | `additionalProperties:false`; aliases `subscriptionId` / `subscription` / `subscription_id`; `action` optional. |
| Registration / availability | Domain `observe`, phase `*`, admitted and provider-visible. Requires no cash to show; cash checked at invoke. |
| Handler | `subscribe` invoke closure (`info-economy.ts:481-660`). |
| Validation / normalization | `normalizeToolArgKeys` then `validateToolArgs` at `runner/dispatcher.ts:1402`; `stringArgAny` resolves aliases. |
| Duplicate gate | `hasActiveSubscription(info.subscriptionRecords, subscriptionId, current)` → `ALREADY_ACTIVE`, returns original state (`:595-606`). |
| Stale/expired handling | `pruneExpiredSubscriptions` (`:592`) drops expired records before appending the new one; a stale record itself is filtered by `activeSubscriptions` (`:127`). Cancelling an already-expired record returns `PRECONDITION_FAILED` (`:526-537`). |
| Cash gate | `state.finance.cashCents < offer.costCents` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` (`:615-625`). |
| Owner-hours gate | `ownerHoursError` against `MAX_OWNER_WORK_HOURS_PER_DAY` (16) (`:544`, `info-common.ts:19`). |
| Engine mutation | `createActiveSubscription` (`engine/info-subscriptions.ts:103`): expiry `addInfoDays(startedAt, durationDays - 1)` (`:107`); copies catalog terms; then `payCash(state, offer.costCents, ...)` (`info-common.ts:55`) → `postLedgerEntry` `professional_fees` debit / `cash` credit; `addOwnerHours`; `withInfo` stores `subscriptionRecords` + legacy id array. |
| Persisted state / invariant | `extendedSystems.infoNetwork.subscriptionRecords`; `assertSubscriptions` (`invariants-community.ts:300`) bounds array, unique ids, known id, catalog-matching terms, valid expiry day 1..365. |
| Observation / alert | `get_subscriptions` returns active records; purchase result publishes `expiresAt` from the persisted record (`info-economy.ts:653-656`). |
| Ledger / NAV | One expense posts once; no prepaid asset is booked, so `cash` and therefore NAV drop by the catalog price. Re-invoking the same arguments is deduped by the dispatcher idempotency cache (`dispatcher.ts:961-1030`). |
| Evidence class | `source-verified` |

## Evidence matrix

| Check | Anchor | Result |
|---|---|---|
| One cash expense | `payCash` + `subscribe` handler | one `postLedgerEntry` with two lines |
| Unique id | `hasActiveSubscription` + invariant `ids` set | duplicate prevented; invariant rejects duplicates |
| Expiry day recorded | `createActiveSubscription` `expiresYearIndex`/`expiresDay` | 365 inclusive days (day 1 → day 365) |
| Duplicate fails safely | `info-economy.ts:595` | `ALREADY_ACTIVE`, state untouched |
| Stale/expired fails safely | `info-economy.ts:526` | `PRECONDITION_FAILED` on cancel; expired records pruned on purchase |
| Unknown id | `subscriptionDefinition` catch | `UNKNOWN_ID` + `available` |
| Cancel does not refund | `info-economy.ts:509-573` | `refundCents: 0` |
| Cash/NAV once | ledger + no residual asset | cash decreases once; NAV cash component decreases once |
| Committed-artifact test | `tests/subscription-cap.test.ts` (purchase, prune, duplicate cap, forged-term rejection) | expected behavior corroborates source |

## Findings

- **F-04 (Low):** `MAX_SUBSCRIPTIONS` guard at `info-economy.ts:609` is
  unreachable through the public surface (bounded catalog + duplicate check).
- **F-07 (Low):** cancelling sets `expiresDay` to the current day; inclusive
  expiry means coverage continues for the rest of that day while the response
  publishes `expiresAt: currentDate`. See `findings-and-fixes.md`.

