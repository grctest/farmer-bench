# 5. Recurrence and invariants

**Stage verdict: mostly functional — contracts survive ticks and year boundaries, settlement
is once-keyed and invariant-checked, and fresh offers skip a used year. The invariant is narrower
than the handler rule and the cross-year seam path is unsafe (`PS-03`, `PS-06`).**

`assertApiaryContracts` is registered in the authoritative invariant list and runs on full state
validation. It checks contract ids, dates, statuses, live colonies while accepted, no overlapping
accepted colony windows, and re-derives settlement from `settlementKind` and `feeFactor`. The
public offer/accept path enforces one contract per year by skipping a year that already has a
contract and rejecting a duplicate offer/deposit. The invariant itself does not enforce the
one-contract-per-year rule or that an accepted contract carries a `fieldId`.

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | contract state validation | `assertStateInvariants` → domain row `apiary contracts` | — | pure validator | runs on full state validation and Night close | `assertApiaryContracts` | throws on invalid state | — | `src/farmbench/engine/state/invariants.ts#STATE_INVARIANT_DOMAINS` (row at line 175); `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Exposed | fresh offers | `manage_bees` `offers` | `pollinationOffers` | read-only | — | reads `apiaryContracts`; skips a used year; returns none past next year | offer list or explanatory `reason` | none | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` | source-verified |
| Reachable | year boundary | `accept_contract` | accept branch | rejects duplicate accepted contract for current year; stale offer returns `freshOfferId`; offer id carries `yearIndex` | Night settlement at `endDay` | contract `yearIndex` and `acceptedYearIndex` validated | `contractDaysRemaining` across the year boundary | settlement once-key includes year | `src/farmbench/tools/livestock/registry-apiary-contracts.ts`; `src/farmbench/engine/apiary-booking-fee.ts#pollinationSettlementOnceKey` | source-verified |
| Executed | invariant checks | — | `assertApiaryContracts` | — | every full validation; `runTick` invokes; `assertStateInvariants` includes it | unique ids; non-empty ids; `yearIndex >= 0`; `startDay`/`endDay` 1..365; `endDay >= startDay`; `feeCentsPerHive >= 0`; non-empty `colonyIds`; `acceptedYearIndex <= yearIndex`; same-year `acceptedDay < startDay`; status in `accepted|settled`; `settlementKind` in `booking|delivery` | throws `TypeError` on violation | — | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Executed | colony liveness | — | `assertApiaryContracts` | — | — | accepted contracts require every named colony to exist; settled contracts retain departed ids | — | — | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Executed | no overlapping windows on shared colonies | — | `assertApiaryContracts` | — | — | nested loop rejects two accepted contracts whose windows overlap and share a colony | — | — | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Executed | settlement recomputation | — | `assertApiaryContracts` | — | — | `bookingSettlement = round(fee × colonies × 0.25)`; delivery is floored at booking; `expectedSettlement` must equal persisted `settlementCents` | — | matches Night settlement | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Effective | once-keyed cash | — | `postOnceKeyedLedgerEntry` | deposit, refund and settlement each use an offer-key marker | Night | ledger markers survive state repair | — | no duplicate credit for the same contract-year | `src/farmbench/engine/apiary-booking-fee.ts#pollinationDepositOnceKey`; `#pollinationDepositRefundOnceKey`; `#pollinationSettlementOnceKey` | source-verified |
| Observable & recoverable | status readout | `get_observation`, `get_apiary_quality` | projection | none | — | `contractStatus`, `contractSettlementDue`, `contractSettlementNotice`, `settlementKind`, `settlementNote` | agent can see an unsettled contract past its end day | — | `src/farmbench/engine/observe-views.ts` (contract block) | source-verified |
| Settled & durable | retention | — | `createApiarySystem` | settled contracts kept while `yearIndex` delta <= retention window | Night | `HARVEST_SUMMARY_RETENTION_YEARS` pruning; once keys remain | `inspect_contracts` returns retained history | — | `src/farmbench/engine/bees.ts#createApiarySystem` | source-verified |
| Repeatable | next-year offers | — | `pollinationOffers` | once a year has any contract, `yearIndex += 1`; if `yearIndex > currentYear + 1`, no offers | — | `contracts.some(contract => contract.yearIndex === yearIndex)` | offers shift to next year | — | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` | source-verified |

## Trace detail

- **Invariant coverage.** `assertApiaryContracts` checks every accepted contract names live colonies,
  unique ids and no overlapping colony windows; it verifies settled contracts carry consistent
  `fulfilledColonies`, `feeFactor`, `settlementKind` and `settlementCents`. It is listed in
  `STATE_INVARIANT_DOMAINS` and therefore runs on full state validation (including Night close). The
  Night settlement itself recomputes the same fields before writing them, so a settlement cannot
  drift from its invariant.
- **One contract per year.** `pollinationOffers` chooses `yearIndex = projectedThisYear ?
  currentYear : currentYear + 1`, then increments while `contracts.some(c => c.yearIndex ===
  yearIndex)`, and returns `[]` when the result exceeds `currentYear + 1`. `accept_contract`
  re-derives `currentOffers` and only accepts an offer from that set, rejects a duplicate accepted
  contract for the current clock year with `DUPLICATE_YEAR`, and rejects a duplicate offer id or
  already-posted deposit once-key. The invariant does **not** encode this rule directly
  (`PS-06`).
- **Year boundary.** Contract ids and once keys include the year; `pollinationSettlementOnceKey`
  uses the offer key plus contract year, so a repair that re-enters a contract cannot settle twice.
  `acceptedYearIndex` may be earlier than `yearIndex`, allowing a next-year contract to be booked
  in advance. The invariant only requires `acceptedDay < startDay` when the acceptance and contract
  years match.
- **Fresh offers after settlement.** Once the year's contract settles, it remains in
  `apiaryContracts` (settled history) so offers for that year stay skipped. After the clock rolls
  to the next year, a fresh offer set is generated from the next year's stands or the nectar-season
  fallback.
- **Gaps.** The invariant does not enforce "one accepted contract per year" or require a
  `fieldId` on an accepted contract, both of which the handler relies on. The cross-year accept
  path can also accept a next-year contract on a colony already bound to a current-year contract,
  overwriting the single seam (`PS-03`).

## Stage gates

- Exposed: **yes** — invariant registered; offers and inspect readbacks are public.
- Reachable: **yes** — contracts survive ticks and year boundaries; fresh offers skip used years.
- Executed: **yes** — invariant runs on full validation; Night settlement recomputes.
- Effective: **yes** — once keys and settlement recomputation prevent double credit.
- Observable & recoverable: **yes** — contract countdown and settlement-due notice.
- Settled & durable: **yes** — settled history retained; invalid state throws.
- Repeatable: **partial** — handler-level one-contract-per-year is not mirrored in the invariant,
  and cross-year seam handling is unsafe (`PS-03`, `PS-06`).

## Findings touching this stage

- [PS-03 — Medium](findings-and-fixes.md#ps-03--medium--cross-year-acceptance-and-single-seam-overwrite)
- [PS-06 — Low](findings-and-fixes.md#ps-06--low--assertapiarycontracts-omits-one-per-year-and-field-binding)


---

## Post-remediation status (2026-12-31)

All findings touching this stage are implemented and verified; see the implementation status table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and the commands in [verification.md](verification.md#post-remediation-verification-2026-12-31).
