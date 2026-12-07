# Stage 5: Dual-path probe

Hit both the explicit tool and a Night path on one verified record and count cash credits and ledger postings.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes (explicit) / engine-internal (Night) | |
| Reachable | **Not within one season** | Night needs expiry (`ecosystem-markets.ts:623-635`) |
| Executed | **Not verifiable** | no dispatcher probe authorized |
| Effective | n/a | |
| Observable | n/a | |
| Settled/durable | n/a | |
| Repeatable | n/a | |

## Intended probe

1. Enroll a one-season record on day 10 in a field, file the practice, verify it.
2. Call `settle_ecosystem_credits`; read cash and `other_income`.
3. Advance to Night and let the auto path touch the same record.
4. Count `Ecosystem credits` / `Auto-settle ecosystem credits` postings and `ECOSYSTEM_CREDITS_SETTLED` notices.

## Result

Source analysis shows the Night half cannot happen: the record's `endsYearIndex` is 1 after a year-0 enrollment, so no Night in a 365-day run sees it as expired. The probe would show one explicit posting and nothing from Night. A true dual-path collision needs a run that crosses into year 1, outside the fixed horizon.

## What works

The guards would prevent a double payment if the collision occurred, by construction of the marker checks in stage 4.

## What is broken or missing

The scenario the prompt asks for (both paths on one record) is not reachable in the season (F-05-1). Whether the two paths would agree on the paid amount is also unverified (F-05-3).

## Fix

Make verified credits settle at a Night inside the season, then add a regression that settles explicitly and asserts the Night pass emits no second posting.
