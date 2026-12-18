# Stage 5 — Mortality (`dailyMortality`, `settleMortality`, `advanceHerdForTick`, head/value removal, sale eligibility)

**Stage verdict: Fully functional (source-verified).** Shortage mortality is derived on Night from sufficiency and condition, settled as integer head loss with a bounded fractional debt, written to `HerdState`, recorded as death movements, and written down in book value through the shared `removeHeadAndValue` authority. Sale eligibility is gated by the authoritative livestock sale gate. Timely top-ups raise sufficiency before the Night settlement, so they avert the loss in the same source path.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | Pass | No dedicated "mortality" tool is needed: `get_herd_status` publishes head, care/withdrawal, `reserves`, and notices; `get_livestock_movements` (`foundation.ts:1108-1140`) publishes death movement pages; `get_observation` publishes alerts. |
| Reachable | Pass | Mortality is a system effect, not a player action; the persona reaches it through feed/water top-ups (stage 3) before Night. |
| Executed | Pass | `settleMortality` (`livestock-tick-helpers.ts:387-494`) called at `livestock-tick.ts:1560-1581`; `dailyMortality` (`livestock-reserves.ts:194-269`) called inside it at `:448-454`; `updateLivestock` applies `mortalityHeadLost` (`livestock.ts:278-284`). |
| Effective | Pass | `head` decreases; `valueCents` reduced via `removeHeadAndValue` (`livestock.ts:322-326`); death movements appended; `finance.cashCents` unaffected directly; NAV herd bucket rescaled by surviving head/health/condition. |
| Observable / recoverable | Pass | Death movements with `kind:'death'`, year/day stamps; care/neglect notices; `reserveAlerts` warn before the loss; `recordCareTask` water/feed credits are once-per-day/tick. |
| Settled / durable | Pass | `assertLivestock` bounds head/reserves; `assertStateInvariants` checks id uniqueness and ledger balance; `removeHeadAndValue` throws unless `valueRemoved + remaining == startingValue`; `livestockWriteOffEntries` posts the mortality write-off. |
| Repeatable / economical | Pass | `tickMortalityDebt` carried and clamped to [-0.999, 0.999] (`:470,487`), so fractional risk accumulates across ticks instead of rounding to zero; repeated shortage/recovery cycles are deterministic. |

## Complete trace

- **Public tool / action and exact schema (source-verified).** `get_herd_status` (closed schema) for head/reserve/condition state; `get_livestock_movements(herd_id?, cursor?, limit?)` for death records; `get_observation` for alerts. `manage_water`/`manage_livestock action=water|feed` are the top-up routes (schema exposure gap BC-04).
- **Registration / availability predicate.** `foundationToolEntries` includes both reads and is phase `*`; mutation tools are phase M/A/E with livestock prerequisite.
- **Handler.** `herdStatus` and movement handler (`foundation.ts:1108-1140`); `manageLivestock`/`feedLivestock`/`waterLivestock`.
- **Engine mutation (source-verified).**
  - `dailyMortality(input)` (`livestock-reserves.ts:194-269`): baseline 0.0002/day; feed shortfall +(1-feed)*0.02, water +(1-water)*0.035, condition<3 +(3-condition)*0.004, low health, thermal, crowding, disease, young/old, missed colostrum and mineral deficiency terms; rate clamped to 1; `headLost = ceil(head*rate)` only when rate ≥ 0.5, else `floor`.
  - `settleMortality(input)` (`livestock-tick-helpers.ts:387-494`): `dailyMortality` uses only head/condition/health/feed/water; other causes enter through `extraMortalityRate` (cover, thermal, disease, mastitis, deficiency, neonatal, grazing, overstock, hazard, within-herd prevalence, cohort/health, `dMortality`). Debt = `head*dailyLoss.rate - dailyLoss.headLost + head*extraRate + priorDebt`; integer losses drawn while debt ≥ 1, bounded by `headAfterFox`.
  - `updateLivestock` (`livestock.ts:186-342`) applies `mortalityHeadLost` (capped at head), reduces `valueCents` through `removeHeadAndValue`, and keeps feed/water reserves and health consistent.
  - `advanceHerdForTick` (`livestock-tick.ts:727`) orchestrates fox raid → gestation → thermal reserve → disease → `herdSufficiency` → `settleMortality` → `updateLivestock` → `finalizeHerdTick`.
  - Death movement recording: `livestock.ts:629-640` counts this-tick `kind:'death'` movements; `appendHerdMovement` (`livestock-movements.ts`) keeps the earliest purchase proof under `HERD_MOVEMENT_CAP=256`.
  - Book write-down: `settleHerdBookValue` (`livestock.ts:580-589`), `livestock-value.ts#removeHeadAndValue`, `#applyMortalityWriteDown`, `#livestockWriteOffEntries`.
  - Sale gates: `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleGate`, `#livestockSaleEnablingTool`; `checkLivestockSaleAllowed` in `get_herd_status` withdrawal block; `saleGateForHerd` in `herdDecisionProjection`.
- **Scheduler / Night caller.** `createLivestockSystem` → `advanceHerdForTick`; `dailyLoss` is non-null only when `night` (`livestock-tick-helpers.ts:447-455`) — shortage mortality settles on Night, matching the four-phase clock.
- **Persisted state / invariants.** `HerdState.head`, `valueCents`, `tickMortalityDebt`, `movements[]`, `clinicalSick`; `assertLivestock` (health 0–100, non-negative reserves, sow cap), `assertStateInvariants`, `assertHerdMilkingAndStamps`.
- **Observation / alert.** `reserveAlerts` high severity when cover <1 day; `nutritionShareAlerts` (dead helper); death movement history via `get_livestock_movements`; `clinicalSick` refusal with `CLINICAL_SICK_CODE` shared by sale/delivery paths.
- **Ledger / NAV settlement.** Mortality write-off via `livestockWriteOffEntries`; no cash mint; `scoreFarmRun` herd bucket prices surviving head × health × condition (`zone-observability.ts#livestockNavValueCents`); `terminalSettlementPayout` on forced basis only.
- **Exact source symbols (source-verified).** `livestock-reserves.ts#dailyMortality`; `livestock-tick-helpers.ts#settleMortality`; `livestock-tick.ts#advanceHerdForTick`; `livestock.ts#updateLivestock|#createLivestockSystem|#settleHerdBookValue`; `livestock-value.ts#removeHeadAndValue|#applyMortalityWriteDown|#livestockWriteOffEntries`; `livestock-movements.ts#appendHerdMovement|#HERD_MOVEMENT_CAP`; `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES|#livestockSaleGate`; `livestock-health.ts#checkLivestockSaleAllowed`.

## Timely top-ups avert loss — source argument

Full feed/water reserves → `feedSufficiency = waterSufficiency = 1` (`livestock-tick-helpers.ts:344-368`) → `dailyMortality` feed/water terms vanish and `conditionDrift` keeps +0.02/day (`livestock-reserves.ts:153-180`) → no shortage head loss on the next Night. Frozen water lowers `waterAvailabilityForHerd`, so a fill alone does not restore sufficiency unless thawed/heated or the water is drinkable (`livestock.ts:240-246`). This is a mechanism proof, **not** a runtime-probed guarantee (a specific seed/weather realization was not executed).

## Notes / limitations

- Cause-specific inputs supported by `dailyMortality` (thermal, crowding, disease, age, colostrum, deficiency) are not passed by `settleMortality`; those causes are applied through `extraMortalityRate` instead. Both are state-derived; no double-credit of feed/water causes was found.
- No runtime probe; head-loss arithmetic was verified by reading the formulas, not by running a mortality scenario.
