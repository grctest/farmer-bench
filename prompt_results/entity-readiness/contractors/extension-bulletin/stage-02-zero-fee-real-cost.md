# Stage 2 — Zero-fee access and real cost

## Stage verdict

**Partially functional.** The 0¢ fee and absence of a subscription gate are real; the 0.25 owner-hours are charged into a live capacity/fatigue seam, but the free read is still blocked at negative cash and duplicate non-market reads are not deduped.

## Persona question

Does a 'free' source actually cost nothing, or does it spend owner-hours and lag? Can an agent with no subscription and zero cash read it, and is the charge observable and consequential?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source=extension_bulletin`; `phase:'*'`, `readOnly:false` `info-advice.ts:205-212` | source-verified |
| Registration / availability predicate | no `available`/`prerequisite`; `availableToolsForState` `registry.ts:519-538` | source-verified |
| Handler | cash gate `:350-359`; hour gate `:360-371`; `advisedVisitCostCents` `:334-339`; `chargeAdviceHours` `:514-524` | source-verified |
| Engine mutation | `chargeAdviceHours` `market-advice.ts:142-166` → `wellbeing.workedHoursToday` + `adviceOwnerHoursToday` | source-verified |
| Scheduler / Night caller | `LaborSystem` consumes hours `labor-system.ts:363-371,485-489`; `ownerHoursForState` `scheduler/capacity.ts:344-357` | source-verified |
| Persisted state + invariants | `adviceOwnerHoursToday` invariant `invariants-extra.ts:1186-1192` | source-verified |
| Observation / alert | `get_owner_status` via `ownerStatusPayload` `wellbeing-system.ts:433-490` | source-verified |
| Ledger / NAV settlement | no posting when `visitCostCents <= 0` `info-advice.ts:481-484` | source-verified |
| Exact source symbols | `advisedVisitCostCents`, `advisedLagDays`, `adviceSubscriptionMultiplier`, `chargeAdviceHours`, `adviceOwnerHoursToday` | source-verified |

## Full trace

**Cash gate.** `advisedVisitCostCents(source.id, 0, subscriptions, current)` (`info-advice.ts:334-339`) returns `sourceCostCents` unless a subscription covers the id; `SUBSCRIPTION_CATALOG` covers only `market_analyst`, `paid_weather_service`, `crop_consultant`, `farm_lender`, `equipment_dealer` (`info-subscriptions.ts:32-85,165-175`), never `extension_bulletin`. So required cash is 0 and no subscription is needed. **But** `if (state.finance.cashCents < visitCostCents)` (`:350`) rejects when cash is negative even though the fee is zero; a negative-cash farm cannot take a free read. This is EB-09 (Low) — a free source should bypass the cash gate when `visitCostCents === 0`.

**Real cost.** The 16-hour operator gate uses `adviceOwnerHoursToday(state)` (`:360-371`, helper `market-advice.ts:135-139`). `chargeAdviceHours(state, 0.25)` (`info-advice.ts:514-524`; `market-advice.ts:142-166`) increments `extendedSystems.wellbeing.workedHoursToday` when that seam exists and always increments `infoNetwork.adviceOwnerHoursToday`. The opening `scripted_farm_year` state includes `wellbeing` with `workedHoursToday:0` (`scenario.ts:563-570`), so the charge is real. `chargeAdviceHours` rejects non-finite/negative hours (`:143-145`); the handler passes only the state-derived `source.ownerHours`, so a caller-forged negative charge is impossible.

**Consequence.** `workedHoursToday` is consumed by the nightly labor pass (`labor-system.ts:363-371` → fatigue/injury roll → `workedHoursToday:0` reset at `:485-489`) and by `ownerHoursForState` (`scheduler/capacity.ts:344-357`) for scheduler capacity. So the 0.25 h genuinely spends capacity/fatigue, not just a label.

**Lag.** `advisedLagDays(3, subscriptions, current, source.id)` (`info-advice.ts:397-402`; `info-subscriptions.ts:183-197`) returns 3 because no subscription covers this source. The 3-day value is real for the pending decision signal (stage 4); the `advisory` subscription kind exists but covers only `farm_lender`/`equipment_dealer` (`info-subscriptions.ts:73-84`).

**Settlement.** With `visitCostCents <= 0`, the ledger is untouched (`:481-484`); no fee is minted or double-posted. Owner-hours do not post cash/NAV entries and there is no advice NAV bucket.

## Positive and negative regression scenarios

- **Positive:** From a zero-cash opening state, `get_advice source=extension_bulletin` returns `OK`, `costCents:0`, `ownerHours:0.25`, `lagDays:3`; assert `wellbeing.workedHoursToday` increases by exactly 0.25 and the next night's fatigue/capacity read reflects it.
- **Negative:** With `cashCents=-1`, the current code returns `INSUFFICIENT_FUNDS` for a 0¢ read — after the fix it must return `OK` and charge only hours; with a caller-supplied `ownerHours:-5`, assert the published charge stays 0.25 and `chargeAdviceHours` never sees a negative value.

## Stage findings

EB-09 (Low — free source gated by negative cash). Owner-hours charge itself is source-verified and functional.
