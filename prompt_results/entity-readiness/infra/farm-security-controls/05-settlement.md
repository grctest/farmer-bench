# 5 — Settlement

**Stage verdict: Partially functional.**

The theft loss settles exactly once per event/year against `losses` and `cash`, with the uncovered remainder carried once to `accounts_payable`, and both cash and payables enter NAV. The settlement is real and durable. However, the event lands once a year regardless of the catalog `annual_probability` (`F-S3`), the alarm surface has no loss path (`F-S7`), and the loss is too small to justify any control (`F-S2`).

## Evidence matrix

| Gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Event generation | — | `createEventSystem` | appends `EventState` (`eventId: 'theft'`, severity `low`) | `systems.ts` registers events before finance | `observation.events` | none | `src/farmbench/engine/events.ts#createEventSystem` | source-verified |
| Loss settlement | — | `theftNight` | debits `losses`, credits `cash` | `createFinanceSystem` (night only) | `NOTICE-THEFT-<event>` | once-keyed balanced entry | `src/farmbench/engine/finance/transfers-night.ts#theftNight` | source-verified |
| Cash cap / accrual | — | `postUncoveredObligation` | accrued remainder | same | notice message carries `uncoveredCents` | `losses` debit / `accounts_payable` credit, once-keyed | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` | source-verified |
| Deterrence input | — | `theftDeterrenceFactor` | none | same | status shows the same factor | scales the raw loss | `farm-security.ts#theftDeterrenceFactor` | source-verified |
| NAV reflection | — | `computeNav` | — | — | `navCents` snapshot | cash asset down; `accounts_payable` in liabilities | `src/farmbench/engine/scoring.ts#computeNav`, `navLiabilityTotalCents` | source-verified |
| Alarm path | `raise_security_alarm` | `raiseSecurityAlarm` | alarm record only | `communityComplaintsNight` (standing) | alert | no loss entry | `farm-security.ts#raiseSecurityAlarm` | source-verified (absence of loss path) |

## Trace

1. **Trigger.** `createEventSystem` computes `theftDay = 1 + floor(uniform(seed, 'events', clock.yearIndex, 'theft-day', 0) × 365)`. For the theft row it then checks `annualProbability > 0 && clock.phase === 'night' && clock.day === theftDay`. Because the catalog row is `annual_probability: 0.05` (strictly > 0), the event fires **every year** on the seeded day rather than with 5% probability. For the fixed scenario seed `security-audit`, year 0 theft day is 218.
2. **Severity/base.** The catalog row carries `severity: 'low'`, so `theftNight` prices the base at 2,500c (high 25,000c; medium 10,000c).
3. **Settlement.** `theftNight` skips already-settled events via `settlement:theft:<event.id>:<yearIndex>` and `uncoveredObligationOnceKey`, computes `rawLossCents = round(2500 × theftDeterrenceFactor(next))`, caps the cash leg at available cash, and posts `losses` debit / `cash` credit. Any remainder goes to `postUncoveredObligation(..., 'losses')` → `accounts_payable`.
4. **Observation.** A `THEFT_LOSS` notice states the base, the deterrence multiplier, the cash cap and the accrued remainder.
5. **NAV.** Cash falls by the paid leg; `accounts_payable` rises by the accrued leg and is included in `computeNav` liabilities, so neither leg escapes the score.
6. **Durability.** The once-key prevents a repeat posting on subsequent ticks of the same event, and the year index in the key and event id prevents cross-year collision.
7. **Alarm.** No alarm record is created by the theft event, and no alarm state feeds `theftNight`.

## Gate results

- **Settled — yes.** One `losses` debit per event/year, split across `cash` and `accounts_payable` with an explicit once-key.
- **Durable — yes (source).** The posting survives the tick boundary and enters NAV; `computeNav` treatment is source-verified but not backed by a fixed-seed 365-day NAV run (no runtime probe authorized).
- **Observable — yes.** The `THEFT_LOSS` notice reconstructs the arithmetic from the same factor.
- **Alarm with no loss path — finding `F-S7`.**
- **Event frequency — defect `F-S3`.** The catalog's 5% annual probability is used only as a `> 0` gate.
- **Economic result — negative (`F-S2`).** Base loss 2,500c/year, cheapest control 45,000c → no control pays back; the maximum single-site basket (605,000c) still leaves the loss above 950c/year.

## Findings

- **F-S3 (High)** — theft fires deterministically every year; the 0.05 `annual_probability` is ignored.
- **F-S2 (High)** — settlement loses less than any control costs in a 365-day horizon.
- **F-S7 (Medium)** — no alarm path into the loss settlement.

## Regression scenarios

- **Positive:** with the fixed seed and a synthetic theft event on the current tick, `theftNight` posts exactly one `losses`/`cash` entry, and a second call on the same tick/year posts nothing.
- **Negative:** with cash below the covered loss, the paid leg equals available cash and the remainder appears exactly once on `accounts_payable`; `computeNav` liabilities rise by that remainder. A seed whose annual occurrence draw is ≥ 0.05 must produce no theft event after `F-S3` is fixed.
