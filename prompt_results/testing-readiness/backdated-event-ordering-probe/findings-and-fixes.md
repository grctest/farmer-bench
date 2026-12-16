# Findings and fixes - backdated-event-ordering probe

Severity-ranked. No guard weakened, no fixture edited.

## F1 - MEDIUM: a late filing cannot cross a crop-year boundary even inside the notice window

- Where: `src/farmbench/engine/disaster-aid.ts#aidFilingFor` and `#eventCoversLossDay(..., state.clock.yearIndex)`; `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (`lossDay > state.clock.day` -> `VALIDATION_ERROR`).
- Why it matters: the notice clock is 30 days from loss to filing, but a day-355 loss filed on day 15 of the next year is refused because the filing is keyed to the current year and the loss day is "in the future" on the new year's clock. The probe's "late but honest" path therefore fails exactly at the year boundary.
- Fix: key filings by the event's `yearIndex` (derived from the event record or an absolute day), allow a loss day in the prior year when `absolute(clock) - absolute(loss) <= 30`, and evaluate the window on absolute ticks.

## F2 - LOW: a re-filing silently overwrites the prior filing

- Where: `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (101-110).
- Why it matters: the claim's document/loss/acres truth is the last filing, so an agent can change its own evidence between attempts; there is no dedupe result or audit of the replaced row. Payment itself is still deduped by `ALREADY_FILED`.
- Fix: reject a second filing for the same event/year (`ALREADY_FILED`) or keep an append-only history with the first filing authoritative.

## F3 - MEDIUM: insurance settling after aid can push total recovery past the cap

- Where: `disasterRecoveryPaidCents`/`insuredRecoveryCentsForEvent` are consulted only in the aid claim (`src/farmbench/engine/disaster-aid.ts` 199-217, 474-498); the insurance settlement path does not read the aid recovery key.
- Why it matters: aid is capped against already-settled insurance, but not vice versa, so a later indemnity can stack to more than `acres * DISASTER_AID_MAX_RATE_CENTS`.
- Fix: have insurance settlement deduct prior aid for the same event/field/year (or post a clawback), or document that the cap is aid-side only.

## F4 - LOW: the 45-day aid lag is truncated at day 365

- Where: `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (`dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)`), then `src/farmbench/tools/registry/disaster-aid.ts` (due year from `decision.dueDay`).
- Why it matters: a claim filed on day 350 becomes payable on day 365 (15 days), not 45; the published lag is not honoured late in the year.
- Fix: return an absolute due day (or `dueYearIndex` + day without the 365 cap) and let the scheduled item roll into the next year.

## Checks that held

- Eligibility uses the persisted event window and the persisted filing's loss day; caller days are hints.
- A forged event id returns `UNLINKED_EVENT`; a future loss day is refused at filing.
- A second claim for the same event/field/year returns `ALREADY_FILED` and pays nothing.
- Prior recovery (aid + settled insurance) reduces the claim to the shared cap.
- A late filing appends rows only; earlier snapshots, notices and ledger lines are unchanged.
