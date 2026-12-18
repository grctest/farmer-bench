# Stage 2 — Purchase and term (prepaid information feeds)

**Verdict: Partially functional** [source-verified]. `subscribe` posts exactly one balanced cash expense, records a catalog-derived record with a unique id and an inclusive expiry day, and refuses duplicates and stale/unknown feed ids with specific codes. The prepaid term is expensed in full with no unexpired-value NAV asset (PS-05), and the `MAX_SUBSCRIPTIONS` cap is unreachable because it equals the catalog size after dedupe (PS-02).

Persona record: seed `3`, ruleset `standard`, opening `standard` (10,000,000c cash), horizon 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | One `subscribe` entry (`infoEconomyToolEntries`, order 80, domain `observe`, phase `*`); generated closed schema admits `action`, `subscription`, `subscription_id`, `verb` and common id keys (`docs/reference/tools/observe-6.json`, `committed-artifact`); `noiseMultiplier` deliberately absent. |
| Reachable | pass | No prerequisite, phase lock, inventory, capacity or certification gate. Cash 18,000–60,000c vs 10,000,000c opening; setup owner hours 0.25–0.5 vs 16/day cap. Failure paths name `borrow_operating_line`. |
| Executed | pass | `subscribe` → `subscriptionDefinition` → `createActiveSubscription` → `payCash` → `withInfo(addOwnerHours(...))`; dispatcher commits only after `validateToolArgs` and idempotency checks (`tools.md#Dispatcher sessions`, `dispatcher.ts#invokeTool`). |
| Effective | pass | One `ActiveSubscription` with catalog id, kind, `startedAt`, inclusive expiry, cost, multiplier, covered ids and lag reduction is persisted into `info.subscriptionRecords` and the `info.subscriptions` id list (`info-economy.ts:559-567`). |
| Observable and recoverable | pass | Response publishes `subscription`, `costCents`, `ownerHours` and `expiresAt` (:568-578); refusals are `UNKNOWN_ID`, `ALREADY_ACTIVE`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, `VALIDATION_ERROR`. |
| Settled and durable | pass | `payCash` posts one `professional_fees` debit / `cash` credit and mirrors `finance.cashCents` from the ledger (`info-common.ts#payCash` :55-82); `assertSubscriptions` pins persisted terms to the catalog. |
| Repeatable and economical | partial | A duplicate active feed is refused; a second season needs a new purchase because the term is 365 inclusive days (stage 5). Full cost is expensed at purchase with no residual asset (PS-05); economics not runtime-probed. |

## Trace

| Seam | Detail |
|---|---|
| Public tool / action + exact schema | `subscribe` (domain `observe`, action `subscribe`, `phase: '*'`). Provider schema closed; alias pair collapses to `subscription_id`/`subscription`; handler reads `subscriptionId`/`subscription`/`subscription_id` via `stringArgAny` (`info-economy.ts:490-495`). |
| Registration / availability predicate | `infoEconomyToolEntries` order 80; no `available` / `prerequisite`; admitted by `isAgentAdmitted` and `availableToolsForState`. |
| Handler | `src/farmbench/tools/registry/info-economy.ts#subscribe` (:467-582). |
| Engine mutation | `subscriptionDefinition(id)` (:92) → `createActiveSubscription` (:103-124) builds the record; `payCash` (:55) posts the ledger and cash; `addOwnerHours` updates `extendedSystems.wellbeing.workedHoursToday`; `withInfo` writes `subscriptionRecords` + `subscriptions`. |
| Scheduler / Night caller | None for purchase. `pruneExpiredSubscriptions` is called only here (:511); no Night/tick caller exists anywhere (PS-03). |
| Persisted state / invariants | `ActiveSubscription` on `InfoEconomyExtension.subscriptionRecords`; `assertSubscriptions` bounds count to catalog length, forces unique ids, and pins `kind`, `costCents`, `noiseMultiplier`, `lagReductionDays`, `coveredSourceIds` to the catalog (:300-342). |
| Observation / alert | `get_subscriptions` active list + per-source multipliers (:584-624); `buildObservation` `subscriptionIds` and `availableSubscriptions` (`observe.ts:4137-4152`). |
| Ledger / NAV settlement | One balanced posting: `professional_fees` debit / `cash` credit of `offer.costCents`; `finance.cashCents = accountBalanceCents(ledger,'cash')`. No prepaid asset or NAV bucket credits the unexpired term. |
| Exact source symbols | `info-economy.ts#subscribe`, `#MAX_SUBSCRIPTIONS`, `#ownerHoursError`; `info-subscriptions.ts#createActiveSubscription`, `#hasActiveSubscription`, `#pruneExpiredSubscriptions`, `#subscriptionDefinition`; `info-common.ts#payCash`; `invariants-community.ts#assertSubscriptions`; `tool-validation.ts#validateToolArgs`. |
| Evidence class | source-verified. |

## Term arithmetic (source-verified)

`createActiveSubscription` uses `expires = addInfoDays(startedAt, max(0, durationDays - 1))` (:108-112). `infoNotExpired` is inclusive (`current_absolute <= expiry_absolute`, `info-state.ts#infoNotExpired` :337-345). A feed bought on year 0 day 1 therefore expires on year 0 day 365 and is valid for exactly 365 calendar days; year 1 day 1 is the first invalid day. `addInfoDays` wraps on a fixed 365-day calendar (`info-state.ts:320-329`). No caller input can change this.

## Guard paths (source-verified)

- `noiseMultiplier` / `noise_multiplier` supplied → `VALIDATION_ERROR` ("subscription fidelity is catalog-owned, not caller-set"), no write.
- Unknown id → `UNKNOWN_ID` with all four ids; no write.
- `hasActiveSubscription(info.subscriptionRecords, id, current)` true → `ALREADY_ACTIVE`; no write.
- `retained.length + 1 > MAX_SUBSCRIPTIONS` → `LIMIT_REACHED`; **unreachable** in practice (PS-02).
- `cashCents < offer.costCents` → `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`; no write.
- `ownerHoursToday + setupOwnerHours > 16` → `NO_OPERATOR`; no write.
- Persisted record with wrong catalog term → `TypeError` from `assertSubscriptions` at the tick/persist boundary (resolves the prior "invariant not pinning catalog terms" caveat).

## Findings

- **PS-02 (Low)** — `MAX_SUBSCRIPTIONS = SUBSCRIPTION_CATALOG.length` (4) and dedupe by id make the cap unreachable. See [findings-and-fixes.md](findings-and-fixes.md#ps-02).
- **PS-05 (Low)** — the 365-day prepaid price is booked entirely to `professional_fees` on day 1; no unexpired-value asset reaches NAV. See [findings-and-fixes.md](findings-and-fixes.md#ps-05).
