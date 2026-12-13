# Stage 2 - Application

Question: call `createCertificationApplication`; is it exposed and does it mutate real state?

## Evidence chain

- Tool: `apply_certification` in `src/farmbench/tools/registry/certification.ts` (`certification.ts:81`; handler around lines 100-255). It resolves the definition via `definitionsFrom(context)` (catalog + `certificationsWithTransitional`), validates acres against total farm acres (`certification.ts:140-149`), builds the application with `createCertificationApplication` (`certifications.ts:791-827`), gates unreachable multi-year transitions behind `confirm: true` (`certification.ts:160-179`), checks `certificationPracticeReady` (`certification.ts:180-190`), checks cash, posts the per-acre fee as a balanced `marketing` debit / `cash` credit (`certification.ts:191-211`), appends the application to `extendedSystems.certifications.applications` and recomputes `finance.cashCents` (`certification.ts:212-245`).
- Engine: `createCertificationApplication` rejects non-positive/non-finite acres, computes `feeCents = fee_cents_per_acre * acres`, precomputes `certifiedAt` from `transition_years`, and sets `status: 'certified'` immediately when transition is zero (`certifications.ts:797-826`).
- The insufficient-funds path returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` and no state change (`certification.ts:180-190`).

## What works

The application is exposed, validates, charges real cash, and persists a real application record with acres and fee. It is not a notice-only tool.

## What is broken or missing

- The fee posts to the `marketing` account (`certification.ts:200`) rather than a dedicated certification expense line; harmless for cash but it muddies expense attribution.
- `certificationPracticeReady` (`certifications.ts:387-464`) for the organic category only checks eligible acreage; it does not require any organic practice, whereas welfare/grass-fed/pollinator categories do check state-derived work. An agent can enroll transitional organic with no organic practice at all, then must file two corroborated records.

## Agent impact

Enrollment is straightforward and priced; the agent should know the fee is refund-less and the premium is record-gated.

## Fix

- Keep the fee on a certification-specific account if one exists, or document the `marketing` classification.
- For organic, require at least one state-derived eligible crop stand/history entry (already required by `hasCommodity`) and document that records, not practice, are the audit target.
