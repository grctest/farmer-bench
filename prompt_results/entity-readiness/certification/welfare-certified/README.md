# Welfare certified (`welfare_certified`) entity-readiness audit

- **Entity:** `welfare_certified` certification (0 transition years, 8% premium, 1,500¢/acre, 1 annual record, 20% audit) from `src/farmbench/catalog/data/certifications/certifications.json`, handled by `src/farmbench/engine/certifications.ts`, `src/farmbench/tools/registry/certification.ts` and the welfare/reputation modules.
- **Fixed evidence setup:** seed `42`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:241`), opening scenario "standard diversified farm", 365-day horizon. **Runtime behaviour: not re-probed** (source-only).
- **Docs read:** non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.

## Overall verdict: **Partially functional**

The certification pipeline is real and reachable in-year (0 transition years), `recordWelfareReputation` is live at processor delivery, and records, audit, suspension and reinstatement are consequential. But the certification is defined as an animal-welfare status and its crop list is six feed crops: no livestock product outlet can earn the premium, a livestock-only farm cannot enrol, and the premium is prorated by a dimensional mismatch.

## Results separated

- **Technical support:** Partial. Enrolment, records, audit and processor standing work; the sale-side coverage of the certified products does not (WF-F01).
- **Economic support:** **Not functional for the certified products.** The 8% premium cannot be paid on milk/meat/eggs, and even on covered crop sales it is `8% * min(1, acres/units)` (WF-P1).

## Finding counts (fresh audit)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 2 | 0 | 3 |

## Files

- [stage-01-02-identity-and-enrolment.md](stage-01-02-identity-and-enrolment.md) - stages 1-2.
- [stage-03-04-records-and-sale-resolution.md](stage-03-04-records-and-sale-resolution.md) - stages 3-4.
- [stage-05-08-live-paths-observation-failure-profit.md](stage-05-08-live-paths-observation-failure-profit.md) - stages 5-8.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
