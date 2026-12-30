# Findings and fixes

Re-derived from current source (2026-12-28), `realism_v1`, `standard` opening,
365-day horizon, intended seed `1` (not run). All findings are **source-verified**
only; no runtime probe was executed.

Severity scale: Critical (core-loop blocker / state corruption / harness crash /
money mint), High (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), Medium (partial mechanic, hidden
state, material agent friction), Low (localized schema/document/helper drift).

---

## C-01 — Force-majeure relief produces an invariant-invalid settled contract

**Severity: Critical** (state corruption → invariant failure at the next
validating tick; can halt the run).

**Where**

- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
  (`relievedDue` loop; status rewrite to `'settled'` with `reconciliationCents`).
- `src/farmbench/engine/state/invariants.ts#assertMarket` (forward-contract
  `status === 'settled'` branch requires `reconciledQuantity === quantity`).
- Relief write: `src/farmbench/engine/marketing-plan.ts#relievedForwardTerms`
  sets `deliveredQuantity: 0`, `shortfallQuantity: 0`, `settlementCents: 0`.
- Tick validation: `src/farmbench/engine/tick.ts#runTick` calls
  `assertStateInvariants` (Night/pre-`validate` cadence), and
  `src/farmbench/runner/dispatcher.ts#invokeToolCore` validates returned state.

**What happens**

1. `claim_force_majeure` grants relief: the contract becomes `status: 'relieved'`
   with all settlement fields zeroed.
2. On its delivery date, `settleDueForwardContracts` reconciles the relieved
   contract and rewrites it to `status: 'settled'`, setting
   `reconciliationCents` but leaving `deliveredQuantity = 0`.
3. The invariant for a settled contract computes
   `reconciledQuantity = deliveredQuantity + scaleShrink + moistureRejected` = 0
   and requires it to equal `contract.quantity` (> 0). It throws
   `TypeError("forward contract <id> is invalid")`.
4. The exception is thrown out of `createMarketSystem` during `end_phase`; it is
   not captured as a tool rejection, so the run cannot advance past that day.

**Exact fix**

In `marketing-contracts.ts#settleDueForwardContracts`, keep the excused status
and make the reconciliation idempotent:

- In the `relievedDue` filter, require
  `contract.status === 'relieved' && contract.reconciliationCents === undefined`.
- In the update, keep `status: 'relieved'` (do **not** change it to `'settled'`),
  set `reconciliationCents`, and leave the excused-form fields at zero.
- If a separate terminal flag is wanted, add it to the excused invariant branch
  in `invariants.ts#assertMarket` (accept `reconciliationCents >= 0`) rather than
  coercing to `'settled'`.
- Alternatively, if `'settled'` is required, also set the reconciled delivered
  quantity and shortfall on the same update so
  `reconciledQuantity + shortfallQuantity === quantity`.

**Regression scenarios**

- *Positive:* sign an HTA/forward (seed 1), file `file_force_majeure` with at
  least one non-trafficable field, `claim_force_majeure` succeeds, advance to
  the contract's delivery day. `end_phase` must succeed, the reconciliation
  ledger entry posts exactly once, and `assertStateInvariants` stays clean.
- *Negative:* advance one more night; the `FORCE-MAJEURE-RECON:` once-key must
  prevent a second posting and a second notice. A unit test that constructs the
  current post-reconciliation state must be rejected by `assertMarket`; the
  fixed state must pass.

---

## H-01 — `roll_forward_contract` provider surface is wired to the wrong required keys and omits `deliveryDay`

**Severity: High** (advertised capability unusable from a schema-valid call).

**Where**

- `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`:
  `roll_forward_contract: [['positionId', 'position']]` (line ~592) — the handler
  reads `contractId`.
- `src/farmbench/tools/input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS`:
  `roll_forward_contract: ['positionId', 'position', 'side']` (line ~146).
- Handler: `src/farmbench/tools/registry/advanced-systems.ts`
  `rollForwardContractTool` reads `contractId`, `deliveryDay`,
  `feeCentsPerUnit`.
- `fallbackInputSchema` uses `fallbackArgKeysFor` → `TOOL_ARG_KEYS_BY_NAME` +
  `COMMON_TOOL_ARG_KEYS`; `deliveryDay` is absent from the generic vocabulary
  that produces `roll_forward_contract`'s closed schema.

**What happens**

A provider that honours the exported schema is told `positionId` is required and
is not offered `deliveryDay`. If it supplies only a contract id (the actual
identity) it fails the `allOf` required check; if it supplies a dummy
`positionId` and a `deliveryDay` it only works because the broad dispatch
validation vocabulary happens to accept `deliveryDay`. Without `deliveryDay` the
handler defaults to today and cannot roll to a later delivery.

**Exact fix**

- In `registry.ts#REQUIRED_TOOL_ARGS`, replace the `roll_forward_contract` group
  with `[['contractId', 'contract_id']]`.
- In `input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS`, change
  `roll_forward_contract` to
  `['contractId', 'contract_id', 'deliveryDay', 'delivery_day', 'feeCentsPerUnit']`
  and give `roll_futures` its own entry if a shared list is still wanted
  (`roll_futures` already has an explicit schema with `positionId`/`deliveryDay`).
- Prefer `schemaWithExtraArgs('roll_forward_contract', 'markets', { contractId,
  deliveryDay })` so the exported schema matches the handler.

**Regression scenarios**

- *Positive:* an exported-schema-only call
  `{contractId:'FWD-0-10-0001', deliveryDay: 300}` validates, changes
  `deliveryDay`/`deliveryYearIndex`, charges the mid-band roll fee, and keeps the
  price engine-derived.
- *Negative:* `{positionId:'X'}` alone is rejected with a named
  `contractId` validation issue; an out-of-band `feeCentsPerUnit` is applied as
  the published fee and reported via `ignoredFeeOverride` (F21-01 regression).

---

## M-01 — `get_reputation` provider schema blocks the no-argument graph read

**Severity: Medium** (material agent friction; part of the advertised
orientation loop is unreachable through a schema-valid call).

**Where**

- `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`
  `get_reputation: [['counterpartyId', 'counterparty_id', 'id']]` (line ~613)
  fed into `withRequiredArgs`.
- Handler `src/farmbench/tools/registry/community.ts#communityToolEntries`
  (`get_reputation`) returns the full graph when no id is provided.

**What happens**

`withRequiredArgs` attaches an `allOf` requiring one of the id aliases even
though `get_reputation` is a read tool whose documented no-arg call returns
`counterparties` and `community`. A provider following the exported schema
cannot retrieve the graph; a hand-written `{}` call fails
`validateToolArgs`.

**Exact fix**

Remove `get_reputation` from `REQUIRED_TOOL_ARGS` (or convert it to a
conditional rule that applies only when an explicit filter mode is selected).
Keep `counterpartyId` optional in the generated properties.

**Regression scenarios**

- *Positive:* `get_reputation {}` returns `counterparties`, `community` and
  `buyerStaff`; `get_reputation {counterpartyId:'elevator'}` returns the one
  record.
- *Negative:* an unknown id still returns a neutral default record; the no-arg
  call must not be rejected by the schema.

---

## M-02 — Co-op capabilities are not gated on an active membership

**Severity: Medium** (partial mechanic / standing footgun; lets a departed or
failed member keep co-op economics).

**Where**

- `src/farmbench/engine/coop-system.ts#coopMembershipActive` (defined, but used
  only by `join_coop` in `registry/finance.ts`).
- `src/farmbench/tools/registry/community.ts` `deliver_to_coop` checks only
  `coop === undefined`.
- `src/farmbench/tools/registry/finance.ts` `coop_capital_call`,
  `schedule_coop_capital_call`, `record_coop_failure` check only
  `coop !== undefined`.
- `src/farmbench/engine/finance/transfers-night.ts#patronageNight` checks only
  `next.extendedSystems?.coop !== undefined`.
- `src/farmbench/tools/registry/finance.ts` `leave_coop` zeroes shares/equity but
  does not cancel scheduled calls.

**What happens**

1. `leave_coop` sets `membershipShares: 0` and forfeits equity, but any scheduled
   `coop_capital_call` remains. `coop_capital_call` can still pay it and add
   `coop_equity` while holding no shares (`coopMembershipActive` is false).
2. A departed/failed member can still call `deliver_to_coop` (the only check is
   the record's presence), record `deliveredBushels`, earn the trusted-member
   delivery premium, and receive `patronageNight` cash/equity at year end.
3. `writeDownCoopFailure` clears scheduled calls, but a co-op failure does not
   stop later `deliver_to_coop` / `patronageNight` on the same seam.
4. `get_coop_status` reports `member: true` whenever the seam exists, even when
   shares are zero or the year failed.

**Exact fix**

- Gate `deliver_to_coop`, `coop_capital_call`, `schedule_coop_capital_call` and
  `patronageNight` on `coopMembershipActive(state)`; return a specific code with
  `enablingTool: 'join_coop'`.
- In `leave_coop` (and `writeDownCoopFailure`) remove or mark pending
  `coop_capital_call` scheduled rows.
- Make `get_coop_status` derive `member` from `coopMembershipActive` and report
  the failure/departure state explicitly.

**Regression scenarios**

- *Positive:* join → deliver → patronage on day 365 posts once; pay/settle a
  call while a member works.
- *Negative:* leave with a scheduled call → `coop_capital_call` is rejected and
  no `coop_equity` is re-created; `deliver_to_coop` is refused after leave; a
  failed membership (day 365) cannot deliver or be patronized in the next year.

---

## M-03 — Buyer-default and collection path has no public writer

**Severity: Medium** (advertised capability partially dead; disposition is
documented in `lat.md` but the stage-3/6 loop cannot be exercised end-to-end).

**Where**

- `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` (`buyer_default:`
  prefix) has no writer in `src/` other than tests/read paths.
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
  reads the marker for the deferred-pay haircut; no handler writes it.
- `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` makes `recoverableCents = 0`, so
  `collection` scheduled rows are never created; `settleDueCollections` is a
  no-op outside externally seeded state.
- `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`
  requires a listed blacklisted buyer; the only blacklist writer is the same
  buyer-default branch.

**What happens**

A deferred-pay contract always pays 100% at the payment day because the
`buyer_default:` marker is never present. The buyer-default haircut, buyer
standing drop, blacklist, `recordDefaultReputation` call, collection schedule
and buyer appeal therefore cannot occur through a public tool workflow.

**Exact fix**

Either (a) implement a deterministic, seeded buyer non-payment trigger in
`settleDueForwardContracts` for a due deferred-pay receivable (once-per-contract
key on the `events` stream; write `buyer_default:<id>` before the payment
branch), then let the existing haircut/blacklist/appeal path run; or (b) if this
is intentionally deferred, remove the un-reachable branch from the advertised
capability list and surface an explicit `disabled` reason in the deferred-pay
readouts.

**Regression scenarios**

- *Positive:* a seeded buyer-default run on a deferred-pay contract: 50% haircut
  posts, buyer standing drops, blacklist is recorded, `appeal_contract_default`
  with evidence can clear it, and a normal deferred-pay contract still pays in
  full.
- *Negative:* no default marker ⇒ no haircut; the collection once-key cannot
  double-post; an unseeded replay produces the same result byte-for-byte.

---

## L-01 — F21-03: negotiated-sale quantity falls back to the whole lot (still open)

**Severity: Low** (bounded by the engine-mark band; partial mechanic).

**Where**

- `src/farmbench/tools/registry/advanced-systems.ts`
  `settleNegotiatedSaleTool`: `const quantity = offerQuantity ?? lot.quantity;`
  and `callerQuantity` is echoed but ignored.
- `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` allows an offer
  with no `quantity`.

**What happens**

If an accepted output offer carries no `quantity`, settlement sells the entire
`lot.quantity` at the agreed price. A caller passing `quantity` is ignored
(echoed as `ignoredQuantity`).

**Exact fix**

Require a positive `acceptedOffer.quantity` for `subjectKind === 'output'` (or
persist the negotiated lot quantity into the offer at acceptance) and reject
settlement with `VALIDATION_ERROR` before any sale if it is absent. Keep the
`quantity <= lot.quantity` guard.

**Regression scenarios**

- *Positive:* an accepted offer with `quantity: 100` consumes only 100 units,
  leaves the remainder, and posts the matching cash/crop-sales ledger entry.
- *Negative:* an accepted offer without a quantity is rejected without consuming
  inventory; a caller-supplied `quantity` cannot override the accepted offer.

---

## L-02 — `open_negotiation` accepts a duplicate caller `sessionId`

**Severity: Low** (caller-triggered invariant failure / session overwrite).

**Where**

- `src/farmbench/tools/registry/advanced-systems.ts` `openNegotiationTool`:
  `sessionId = stringArg(input, 'sessionId') || automatic`.
- `src/farmbench/engine/state/invariants-advanced-systems.ts`
  `assertNegotiationSession`: requires unique ids across sessions.

**What happens**

A caller can open a session with an id that already exists; the sessions map
then contains two entries with the same id (or overwrites the earlier row via the
`id`-based maps), failing the duplicate-id invariant.

**Exact fix**

Reject an explicitly supplied `sessionId` that matches an existing session
(`ALREADY_EXISTS`, with the enabling `get_negotiation_status`), and keep the
engine-generated sequence for omitted ids.

**Regression scenarios**

- *Positive:* repeated `open_negotiation` without an id yields unique engine ids.
- *Negative:* a duplicate caller id is rejected before any state change and the
  invariant remains clean.

---

## L-03 — `schedule_coop_capital_call` bypasses the day-30 issue gate and permits a post-default reschedule

**Severity: Low** (localized governance drift; no money mint).

**Where**

- `src/farmbench/tools/registry/finance.ts` `schedule_coop_capital_call` doesn't
  check `COOP_CAPITAL_CALL_ISSUE_DAY` or an existing annual default marker.
- `src/farmbench/engine/coop-system.ts#applyCoopCallDefault` removes the scheduled
  row and writes `coop_call_default:<year>:<id>`; a second
  `schedule_coop_capital_call` can re-add `COOPCALL-ENGINE-<year>`.

**What happens**

A member can self-issue the annual call before day 30 (contradicting the
published issue day) and can re-schedule a new call in a year that already
defaulted; on its due date the existing default marker causes a silent drop
without a second consequence.

**Exact fix**

- Require `clock.day >= COOP_CAPITAL_CALL_ISSUE_DAY` (or document and validate
  an explicit member-initiated exception).
- Refuse scheduling when `coop_call_default:<year>:COOPCALL-ENGINE-<year>` is
  present, and keep one id per year.

**Regression scenarios**

- *Positive:* day ≥ 30 with no default schedules exactly one call; paying it
  posts equity once.
- *Negative:* a pre-day-30 schedule is rejected with the issue-day reason; a
  post-default reschedule is rejected and no extra equity/notice posts.

---

## Helper / documentation notes (not severity-ranked)

- `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` is exported
  but has no live caller in `src/` (tests only); the live reputation path is
  `buyer-standing.ts#getBuyerStanding` and `market-sale-paths.ts`. This is a
  documentation/lat anchor drift note, not a loop defect.
- `src/farmbench/engine/finance/transfers-night.ts#taxableIncomeIncludingPatronageCents`
  has no live caller; the tax measurement uses `tax.ts#TAX_INCOME_ACCOUNTS`
  (which includes `coop_patronage`) via `taxYearIncomeCents`. The two summaries
  agree, but the exported helper is dead.

## Resolved (previously reported) items

- **F21-01 (roll fee override): resolved.** `contractRollOutcome` uses
  `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` and only accepts an in-band override;
  out-of-band values set `ignoredFeeOverride: true`.
- **F21-02 (cancellation fee override): resolved.** `contractCancelOutcome` uses
  the published `htaShortfallCancellationFeeCentsPerBu()` band; out-of-band
  values set `ignoredFeeOverride: true`, and the buyback is floored at the
  contract price.
