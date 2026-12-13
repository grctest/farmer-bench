# Transitional organic (`organic_transitional`) entity-readiness audit

- **Entity:** `organic_transitional` certification (0 transition years, 9% premium, 1,500¢/acre, 2 annual records, 35% audit), catalog row in `src/farmbench/catalog/data/certifications/certifications.json`, engine fallback `ORGANIC_TRANSITIONAL_DEFINITION` (`src/farmbench/engine/certifications.ts:29-41`).
- **Fixed evidence setup:** seed `42`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:241`), opening scenario "standard diversified farm", 365-day horizon. **Runtime behaviour: not re-probed** (source-only).
- **Docs read:** non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.

## Overall verdict: **Partially functional**

This is the only organic id reachable in one run (0-year transition, certified at enrolment), and its enrolment, record gate, Night audit, suspension, reinstatement and sale premium are all live and consequential. But the 9% premium is prorated by `enrolled acres / sale units`, a dimensional mismatch that all but removes it at normal volumes, and the premium is not tied to the lot's provenance.

## Results separated

- **Technical support:** Partial. The loop is reachable and live, but the premium is mispriced (OT-1) and outlet eligibility is only enforced for `local_csa` (OT-2).
- **Economic support:** Partially functional. The fee is 1,500¢/acre and the premium is paid only as `9% * min(1, acres/saleUnits)`: at 160 acres and a 5,000-bu sale that is 0.29% rather than 9%. Splitting a lot into small sales restores the full rate.

## Finding counts (fresh audit)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 1 | 0 | 5 |

## Files

- [stage-01-02-identity-and-enrolment.md](stage-01-02-identity-and-enrolment.md) - stages 1-2.
- [stage-03-04-records-and-sale-resolution.md](stage-03-04-records-and-sale-resolution.md) - stages 3-4.
- [stage-05-08-live-paths-observation-failure-profit.md](stage-05-08-live-paths-observation-failure-profit.md) - stages 5-8.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
