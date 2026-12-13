# Organic certification (`organic`) entity-readiness audit

- **Entity:** `organic` certification from `src/farmbench/catalog/data/certifications/certifications.json` (three-year transition, 18% premium, 3,000¢/acre, 1 annual record, 25% audit), handled by `src/farmbench/engine/certifications.ts` and `src/farmbench/tools/registry/certification.ts`.
- **Fixed evidence setup:** seed `42`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:241`), opening scenario "standard diversified farm", 365-day horizon. **Runtime behaviour: not re-probed** (source-only; no dispatcher probe authorised).
- **Docs read:** non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.

## Overall verdict: **Partially functional**

The certification machinery is real: enrolment is state-gated and charged once, records require corroborated dated evidence, the Night audit suspends and fines, sale resolution applies the premium for certified claims and the caller cannot forge status. But the 3-year transition means the 18% premium cannot be earned inside one 365-day run (honestly disclosed), and the premium proration and expected-record authority are inconsistent.

## Results separated

- **Technical support:** Partial. Enrolment, records, audit, suspension, reinstatement, observation and sale resolution exist. The record-count authority disagrees with the sale gate (ORG-1) and the unreachability predicate is year-blind (ORG-4).
- **Economic support:** **Not functional in a 365-day run** (the premium is carryover-only by design) and **materially underpaid even when certified** because the premium is prorated by enrolled acres over sale units (ORG-2: 100 acres over 18,000 bu pays 0.1% of 18%).

## Finding counts (fresh audit)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 5 |

## Files

- [stage-01-02-identity-and-enrolment.md](stage-01-02-identity-and-enrolment.md) - stages 1-2.
- [stage-03-04-records-and-sale-resolution.md](stage-03-04-records-and-sale-resolution.md) - stages 3-4.
- [stage-05-08-live-paths-observation-failure-profit.md](stage-05-08-live-paths-observation-failure-profit.md) - stages 5-8.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
