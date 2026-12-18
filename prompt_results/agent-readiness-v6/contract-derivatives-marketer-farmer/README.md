# Contract and derivatives marketer farmer - agent-readiness audit

Persona: an AI agent playing one full 365-day season as an elevator-contract marketer whose edge is
price locking (HTA, basis, min-price, forwards, rolls/cancels, collections, buyer defaults) with
options used only to hedge physical grain.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The contract signing/settlement rail, option
  open/settle/mark/margin rail, marketing-plan record, forecast submission and market-rhythm report
  days all exist and are wired. But the central signing tool is not expressible through its exported
  provider schema, forward settlement can write state the invariant hub rejects, and the
  cancel/force-majeure recovery tools can never commit.
- **Economic result: Not verifiable (source-only).** No 365-day run was executed, no seed was
  consumed and no dispatcher probe was authorized. Source-derived arithmetic can show defects but
  cannot establish persona profitability. The reference-year farm is a different persona and all
  three reference seeds are published as unprofitable.

## Evidence basis (recorded on every artifact)

| Field | Value |
| --- | --- |
| seed | none executed (source-only audit; no seed consumed) |
| rulesetId | `realism_v1` |
| opening scenario | `standard` (`CANONICAL_OPENING_ID` in `src/farmbench/engine/state/opening-scenarios.ts`) |
| horizon | 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY`) |
| probe | none. No `bun test`, no check chain, no live model provider, no dispatcher probe. |

Evidence classes used: **source-verified** (read from current source), **committed-artifact**
(committed docs/tests only), **runtime-probed** (none), **historical** (prior-audit leads named in
the task prompt only).

## Stage documents

| Stage | Document | Stage verdict | Headline findings |
| --- | --- | --- | --- |
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | CDM-18 |
| 2 | [stage-2-locking-price.md](stage-2-locking-price.md) | Not functional | CDM-01, CDM-02, CDM-06, CDM-15 |
| 3 | [stage-3-living-with-contracts.md](stage-3-living-with-contracts.md) | Not functional | CDM-03, CDM-12, CDM-14 |
| 4 | [stage-4-collection.md](stage-4-collection.md) | Not functional | CDM-01, CDM-04, CDM-07, CDM-08 |
| 5 | [stage-5-options-hedge.md](stage-5-options-hedge.md) | Partially functional | CDM-05, CDM-09, CDM-13, CDM-17 |
| 6 | [stage-6-plans-and-forecasts.md](stage-6-plans-and-forecasts.md) | Partially functional | CDM-10, CDM-11 |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | CDM-01, CDM-09, CDM-13 |

Cross-cutting deliverables: [findings-and-fixes.md](findings-and-fixes.md) (all 18 findings with
exact fix and regression scenarios) and [verification.md](verification.md) (what was checked, how,
and what remains unproven).

## Finding summary

| ID | Severity | One-line |
| --- | --- | --- |
| CDM-01 | Critical | Forward settlement breaks the contract invariant on scale shrink or moisture-excused bushels (Night harness error). |
| CDM-02 | Critical | `sign_marketing_contract` provider schema omits `buyer`, `quantity`, `type`, `paymentDay`, `maxMoisturePct`, `capacityBu`; a schema-conforming agent cannot sign. |
| CDM-03 | High | `cancel_forward_contract` and `claim_force_majeure` write `cancelled`/`relieved`, which the invariant hub rejects: both tools are dead. |
| CDM-04 | High | A seller shortfall is recorded as a buyer default: buyer blacklist, buyer standing/reputation loss, and a 50% haircut on the farm's own deferred receivable. |
| CDM-05 | High | Short-option maintenance margin is 20% of underlying notional, so a short put needs less margin as it goes in-the-money. |
| CDM-06 | Medium | `maxMoisturePct` is an unbounded caller quality spec (0 accepted); it can excuse an entire contract with no delivery and no buyback. |
| CDM-07 | Medium | `appeal_contract_default` always grants; the seeded review draw is unused and evidence is not scoped to the appealed buyer or contract. |
| CDM-08 | Medium | The buyer-default delayed-collection path is unreachable (recovery 0, no collection producer) and no genuine buyer-nonpayment event exists. |
| CDM-09 | Medium | Both NAV bases omit open futures/option marks and short-option obligations beyond posted margin. |
| CDM-10 | Medium | The marketing plan is stored twice (`state.marketingPlan` and `infoNetwork.marketingPlan`); only one copy is validated. |
| CDM-11 | Medium | Forecast calibration scores weather against a neutral climate instead of the run's persisted regime. |
| CDM-12 | Medium | Force-majeure evidence is an instantaneous non-trafficable-field count over a fixed 4-tick window, persists all run, and can relieve any contract at the cancellation-fee band. |
| CDM-13 | Medium | No physical-grain hedge constraint is enforced when opening or settling options (confirms the open V35-02 lead). |
| CDM-14 | Medium | `roll_forward_contract` declares `positionId`/`position` as required, but its handler reads `contractId`. |
| CDM-15 | Low | HTA-lock and basis-lock fee bands are advertised but never charged; the deferred-pay storage fee helper has no caller. |
| CDM-16 | Low | Futures position ids come from array length while positions are removed, so ids can be reused and fee once-keys suppress later fees. |
| CDM-17 | Low | Option settlement reports zero margin release when settlement cash is exactly zero (short with intrinsic = -premium). |
| CDM-18 | Low | Read-tool provider schemas advertise paging/filter arguments their handlers ignore, so filters silently do nothing. |

## Scope and method notes

- Scope was kept to the elevator-contract price-locking and hedging loop. Co-op membership and
  patronage, crop-production depth and processing were not audited except where a marketing
  decision directly changes them; home life and succession were out of scope.
- Prior-audit leads were treated as historical only. The prompt's implementation note named
  V35-01 (resolved) and V35-02 (open); V35-02 is re-derived from current source as CDM-13 and V35-01's
  area (margin deposits settle once) was re-checked in `depositFuturesMargin`/`postOptionMarginCalls`.
- No source, test, catalog, configuration or `lat.md/` file was modified. `plans/` and `deferred/`
  were not read.
