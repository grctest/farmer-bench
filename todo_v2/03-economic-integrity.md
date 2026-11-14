# 03 — Economic integrity: conservation-tested settlements, engine-owned pricing (P0)

Sources: BM-8 (a–e) · CS-2 · EH-1, EH-5.

## Goal

No agent action creates or destroys value outside the engine's books. After this
task: financed purchases are cash-neutral (plus debt); no settlement or sale
accepts a caller-supplied price or quantity without an engine-derived basis and
inventory consumption; tools are transactional (failed invocations leave the
state hash unchanged unless they explicitly record diagnostic effects); and zone
commit failures produce failed work orders with evidence instead of silent
no-ops.

## Background (as-is)

- `tools/registry/machinery.ts:248-263` + `engine/finance.ts:179-206` —
  `issueTermLoan` already debits loan proceeds to cash; the handler then adds
  `costCents` to cash *again* before posting the purchase debit. Net: buying
  financed hands the farm an extra `costCents` of cash, repeatably.
- `tools/registry/advanced-systems.ts:627-635` — `settle_option` defaults the
  underlying price from the market but accepts any caller `underlyingPriceCents`.
- `tools/registry/logistics.ts:563-565` — `settle_elevator` (lot path) uses a
  caller `priceCentsPerBu` when positive, unlike `sell_spot` which rejects caller
  prices.
- `tools/registry/markets-specialty.ts:122-128,292-314` — quantity and
  `priceCentsPerUnit` are unvalidated inputs; `postSpecialtySettlement` posts
  cash with no inventory check or decrement (the file has no inventory reference).
- `tools/livestock/registry-livestock.ts:898-941`,
  `tools/registry/animal-care.ts:637-665` — `priceCentsPerHead` (and
  `priceCentsPerKg`) override engine cull values with only non-negativity checks.
- `tools/registry-work-order-planting.ts:181-237` (representative) — CRP/plant-back
  violations are written into state, then later validation (acres/seed/cash) can
  still reject; a rejected order leaks diagnostic effects into live state.
- `engine/crop-zone-commit.ts:203,292,351,377` — `try { … } catch { return state; }`
  converts plant/harvest/fertilize/spray zone failures into nothing-happened while
  the order may still book. Silent yield/cost/NAV drift.

## End state

1. One engine service per economic operation (e.g. `purchaseMachine`,
   `settleOptionPosition`, `settleElevatorLot`, `settleSpecialty`,
   `sellLivestock`) owns validation, pricing, inventory mutation, ledger posting,
   and conservation assertions. Handlers parse → call → wrap; they own no
   accounting.
2. Prices are engine-derived (market/contract/catalog curves). Caller-supplied
   marks survive **only** behind a contract/counterparty record and a published
   band; otherwise the arg is removed from the schema (deprecate first if
   providers use it — preservation rule: constrain, don't silently drop the field
   name; keep it accepted-but-ignored only with a recorded warning if compat
   demands it, never as the settlement basis).
3. Every settlement consumes inventory (lot lookup, quantity capped at
   `lot.quantity`, decrement before posting). Cash conservation tests cover all
   five paths.
4. Tools are transactional: validate fully into locals, then apply effects once.
   Any diagnostic effect of a *rejected* call is an explicit, recorded
   `diagnosticEffect` — never incidental mutation.
5. Zone commit: expected domain failures → failed work order + notice/evidence;
   programming errors → typed `FarmBenchError` with `{ orderId, zoneId }`.
   No empty `catch` remains in simulation code.

## Step plan

1. **Conservation tests first** (each must fail today for the documented reason):
   - financed purchase: `cashAfter === cashBefore` (zero-down) and
     `debtAfter === debtBefore + cost`;
   - `settle_option` with absurd `underlyingPriceCents`: settlement equals the
     engine-mark settlement, not the caller mark;
   - `settle_elevator` with `priceCentsPerBu: 10^9`: settles at market price;
   - `settle_specialty_contract` with no matching lot: `UNKNOWN_LOT`, no cash
     movement; with a lot: lot decremented by exactly the settled quantity;
   - livestock `sell`/`cull` with extreme `priceCentsPerHead`: settles at the
     engine curve (or contract band);
   - rejected planting after a violation flag: `stateHash` unchanged (unless the
     result explicitly carries a diagnostic effect);
   - invalid zone commit: throws with order/zone context (fail-loud; the
     reversible failed-order envelope is task-06 follow-up).
2. Fix BM-8a by deleting the duplicate cash top-up. **Implementation finding:**
   conservation already holds — `applyEffects` recomputes `cashCents` from the
   ledger on every post, so the top-up is dead code wiped by the purchase
   posting, not an active mint (verified empirically; audit corrected). Delete
   it as misleading dead code; the conservation test stays as the guard.
3. Constrain each settlement to engine-derived marks in place (market price via
   `marketCrop`/`marketPrice`, engine cull values, lot requirement + inventory
   consumption for specialty); caller marks are accepted-but-ignored with
   `ignoredArgs` in the response. Full CS-2 extraction (engine services owning
   postings) is deferred to structural follow-up; the invariant enforced here
   is *no caller-derived settlement basis*.
4. Refactor planting (then the other mutating handlers) to validate-then-apply;
   add the transactional property test (rejected ⇒ hash unchanged).
5. Replace zone-commit empty catches with fail-loud throws carrying
   `{ orderId, zoneId, operation }` (implemented). Failed-order envelopes
   arrive with task 06's error taxonomy.

## Acceptance criteria

- [ ] All conservation/transactional tests green (financed purchase is a
      guard: conservation already held via ledger-recomputed cash).
- [ ] No settlement handler derives its basis from caller input; every posted
      mark comes from engine state (market/cull values), with caller marks
      accepted-but-ignored and reported in `ignoredArgs`.
- [ ] Every quantity-settling path consumes inventory (lot decrement asserted).
- [ ] No `catch { return state; }` remains in `engine/crop-zone-commit.ts`
      (throws carry order/zone context instead).
- [ ] `bun run check` + `bun test` green; economy changes carry CHANGELOG
      `Comparability:` notes (scores will move — that is the point).

## Verification

- `bun run check` + `bun test`.
- Targeted: tool registry suites for machinery/markets/logistics/livestock,
  engine finance/settlement suites, new `tests/unit/economics/conservation.test.ts`
  (suggested name). Tip: build fixtures with nonzero debt, nonzero inventory,
  and nonzero obligations so double-counts cannot hide.

## Fidelity guardrails

- Constrain, don't delete, negotiation levers: if a caller price was an intended
  negotiation hook, keep it behind `contractId` + band checks with a test proving
  the band binds. Removing the arg outright is allowed only if no provider,
  test, or doc references it.
- Zone-commit strictness must not invent failures: expected domain failures get
  structured codes; only unexpected exceptions become harness errors.

## Risks / notes

- Scores and leaderboard medians will move (task 05 consumes the corrected
  economics). Coordinate golden updates with 01/05 so NAV + time changes land
  with minimal trailer churn.
- Exploit-bot baselines (task 08) should be re-run after this task: several
  "profitable" bots may have been arbitraging these exact paths.
