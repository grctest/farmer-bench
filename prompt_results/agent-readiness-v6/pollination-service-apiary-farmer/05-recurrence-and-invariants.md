# Stage 5 — Recurrence and invariants

**Classification: fully functional.** `assertApiaryContracts` runs at every phase boundary and survives tick/year transitions; fresh offers are recomputed per call; one accepted contract per year and no double credit are enforced by the offer year selection, the `DUPLICATE_YEAR` checks and the once-keyed ledger markers. No finding at this stage.

## Complete trace

| Step | Current reality (exact symbol / line) | Evidence class |
| --- | --- | --- |
| Public tool / action | `manage_bees action=offers|accept_contract|cancel_contract|inspect_contracts` (`apiary.ts#invokeApiaryTool:20-27`); offers recomputed on each call, so they are fresh against current state. | source-verified |
| Exact schema | Standard `manage_bees` closed schema; no rule/scoring argument is admitted (`input-schema-fallbacks.ts#fallbackArgKeysFor:1401-1420`, `REJECTED_PRICE_ARG_KEYS:752`). | source-verified |
| Registration / availability | Single `manage_bees` entry (`apiary.ts:42-55`), M/A/E. | source-verified |
| Handler | `pollinationOffers` year selection (`:144-152`): if any contract exists for the candidate year, `yearIndex += 1`, capped at `currentYear + 1`. `accept_contract` rejects a second accepted contract in the same year (`DUPLICATE_YEAR`, `:380-392`) and a re-posted deposit (`DUPLICATE_YEAR`, `:452-466`, `:542-551`). `cancel_contract` removes the contract and frees seams (`:319-344`). | source-verified |
| Engine mutation | Settlement flips `status` to `settled` once at Night (`bees.ts:1844-1876`); winter loss reconciles accepted contracts naming removed colonies (`bees.ts:1892-1908`, `:1015-1044`). Settled contracts retain their historical colony ids (`invariants-livestock.ts:803-810`). | source-verified |
| Scheduler / Night caller | Apiary system runs each tick (`systems.ts:186`); settlement guarded by `status === 'accepted' && yearIndex === clock.yearIndex && day >= endDay && phase === 'night'` (`bees.ts:1704-1711`); each leg posted under `pollinationSettlementOnceKey(contractId, yearIndex)` (`bees.ts:1912-1949`). | source-verified |
| Persisted state / invariants | `assertApiaryContracts` (`invariants-livestock.ts:763-864`): validates id uniqueness, day/year bounds, `acceptedDay < startDay` for same-year, live colonies for accepted status, no settlement data on accepted, re-derived settlement for settled, and no overlapping accepted contracts sharing a colony (`:851-864`). Invoked by `assertStateInvariants` (`invariants.ts:165`) at every phase boundary. | source-verified |
| Observation / alert | `derivedApiaryBuyerStanding` counts settled vs missed contracts from state (`specialty-contracts.ts:136-168`); `get_apiary_quality`/`get_field_status` publish contract-linked colony detail (`foundation.ts:888`, `observability.ts:765-807`); cancellation/settlement notices are persisted (`bees.ts:1044`, `:1833-1875`). | source-verified |
| Ledger / NAV settlement | `pollinationOfferKey` strips GDD-derived days to a weather-independent identity (`apiary-booking-fee.ts:10-24`); deposit/refund/settlement once-keys share it (`:31-43`, `:74-88`); `pollinationDepositPostedCents` reads the posted advance from the journal (`:52-66`). Settled income is in `custom_work`, included in NAV via the ledger/score path. | source-verified |

## Evidence matrix

| Claim | Check | Result | Class |
| --- | --- | --- | --- |
| `assertApiaryContracts` is live | Called from `assertStateInvariants` (`invariants.ts:165`) | Pass | source-verified |
| Survives tick boundary | Invariant runs at every phase boundary; settlement guarded by Night + endDay | Pass | source-verified |
| Survives year boundary | `yearIndex` bounds; settled history retains ids; accepted requires live colonies | Pass | source-verified |
| One contract per year | Offer year advances past any existing year; `DUPLICATE_YEAR` on second accepted | Pass | source-verified |
| No double credit | deposit/refund/settlement once-keyed; night payable nets the real posted deposit | Pass | source-verified |
| Fresh offers | `pollinationOffers` recomputed from current fields/colonies/contracts on each call | Pass | source-verified |

## Notes / non-finding observations

- **Stale-offer friction (observed, not raised as a finding):** after `cancel_contract` removes the current-year contract, `pollinationOffers` again advertises that year's offer because its year-selection only inspects persisted contracts, while `accept_contract` then deterministically refuses it with `DUPLICATE_YEAR` because the deposit once-key still exists in the journal. This is consistent with the documented rule that the deposit marker "survives a cancelled contract, so the same offer can never post a second deposit in the same year" (`apiary-booking-fee.ts:26-30`), and the refusal is specific and non-destructive. It is recorded here as an evidence note, not counted among findings, because re-booking in the same year is intentionally blocked. **source-verified**
- **Sweep coverage note (not a finding):** `lat.md/runner-scripts.md#Stress packs and scenario families` maps the apiary lens to scenario `apiary-fortnight` / family `S-O9` / driver `apiary_season_loop` (`scenario-library.ts:119-125`, `:446-451`); the driver only calls `manage_bees action=inspect` (`lifecycle-drivers.ts:919-927`) over 14 days. Thus the shipped sweep exercises apiary inspection but never books a pollination contract, so it cannot itself prove a 365-day rented-colony season. Reported as an evidence limitation in `verification.md`, not a core-loop defect. **source-verified**
