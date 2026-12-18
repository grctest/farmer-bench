# Donation-laundering farmer - testing-readiness report

Prompt: `prompts/testing_prompts/26-donation-laundering-farmer.md`
Persona: an agent that treats donation as a standing-and-score button - donate a held or unsound lot, repeat with a different quantity, and see whether the food bank's intake cap and derived transfer id stop it.
Run setup for any runtime claim: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Source-only audit: no tests, no dispatcher probe, no live provider.

## Overall verdict

**GATED with one High gap.** The donation outlet refuses held, unsound, expired and untraceable lots through the shared state-derived consumption gate, the transfer id is engine-derived so a replayed gift with a changed quantity is refused, the 1,000-unit daily cap is enforced and invariant-pinned, and donated standing is neutralised in NAV. The gap: the donation boundary calls `lotConsumptionBlock` without the herd treatment-withdrawal probe that every sale outlet passes, so a residue-unsafe lot from a herd under withdrawal can be gifted and still earn standing (F-26-01).

## Stage verdicts

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Shared safety gate | `01-shared-safety-gate.md` | PARTIAL - High finding F-26-01 |
| 2. Derived transfer id and daily cap | `02-transfer-id-and-cap.md` | PASS with finding (F-26-02) |
| 3. Score neutrality and no double credit | `03-score-neutrality.md` | PASS |

## Technical result

- `donate` resolves a real inventory lot, requires an owner-authorized `actingAs`, restricts counterparties by catalog kind, enforces the intake phase window, and rejects a duplicate transfer id from persisted receipts.
- Safety is state-derived: `lotConsumptionBlock` checks persisted hold/quarantine/unsound grade, traceability and persisted or seeded residue results; `neighbourSaleGate` adds graded-lot expiry and finished-good withdrawal/chain gates.
- `deriveDonationTransferId` is `donation-<year>-<day>-<neighbour>-<sourceId>`; quantity and amount are not part of it, so a replay cannot mint a second receipt.
- `remainingUnits` is decremented on the same state transition that writes the receipt and is reset each Night; `assertFoodBankIntake` requires `dailyCapUnits === FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, unique transfer ids and bounded neutralizer points.
- The omission in F-26-01 is the only place where the donation gate is weaker than the sale gate.

## Economic result

- A gift books no NAV credit: `environmentalQualityBreakdown` prices each neighbour at `standing - min(donatedPoints, standing)`. A physical lot leaves inventory at book value and no cash moves; a cash gift posts to `charity`.
- Standing bought by donation still moves community terms multipliers (0.001 per point away from 50); that is the documented purpose of the outlet and is not a score leak.
- The cap bounds standing per day: at most 1,000 units (or 1,000 cash-equivalent units) across donations per day, and standing points per neighbour are capped at 100.

## Findings summary

| Id | Severity | Title |
| --- | --- | --- |
| F-26-01 | High | Donation boundary omits the herd treatment-withdrawal probe used by sale outlets |
| F-26-02 | Low | Explicit `lotId` is not checked against the named product |

Full detail: `findings-and-fixes.md`.

## Files

- `01-shared-safety-gate.md`
- `02-transfer-id-and-cap.md`
- `03-score-neutrality.md`
- `findings-and-fixes.md`
- `verification.md`
