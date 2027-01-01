# Prompt: The certified-organic + ecosystem-services farmer

Audit of `prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md`, re-derived from the current source tree on 2026-12-28. No dispatcher probe, `bun test`, full check chain or live model provider was run. Source-first analysis; prior audits were used only as leads.

## Fixture

| Dimension | Value |
|---|---|
| Seed | `certified-organic-audit` (declared fixture for arithmetic; no runtime probe executed) |
| Ruleset | `standard` (`difficultyRunConfig` stamps `standard`; no rule edits) |
| Opening scenario | `standard` canonical opening (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days, crop year index 0, days 1..365 |
| Opening state | cash 10,000,000c, operating line 5,000,000c, one field `F-001` (40 ac), baseAcres corn 20 / soybean 16 / winter_wheat 4, APH 180/55/65 |

## Overall verdict

**Implemented and verified (2026-12-30 remediation).** All eleven findings COEF-01..COEF-11 are implemented at the root cause and covered by regression tests; see the [Implementation status](findings-and-fixes.md#implementation-status) section and [verification.md](verification.md#remediation-verification-2026-12-30). The certified-organic + ecosystem-services loop now has a deferred-side audit window, duplicate-safe records, multi-year ecosystem stacking coverage, non-latching verification retries, a full ecosystem program catalogue, onboarding profit levers, certification expiry/renewal, cleared healthy compliance rows, one certification-definition accessor across sale paths, and unknown-program validation on `apply_grant`.

Original audit verdict (2026-12-28, source-only, retained for history): **Partially functional** (source-only audit; no runtime success is claimed).

- **Technical support (audit, now remediated)**: the certification, records, ecosystem-credit and program tool surfaces are registered once, provider-visible, state-backed and wired to live Night/scheduler callers. The audit's remaining defects (duplicate record evidence, first-Night audit latch, missing `expiresAt`, start-year-only ecosystem guards, latching malformed verification, missing program catalogue/onboarding levers) are fixed; COEF-04 and COEF-11 were already fixed in the current tree and are re-verified by regression tests.
- **Economic result**: an in-season pathway exists (organic_transitional at 9%, local CSA at 12% + food-hub 8%, one ecosystem program per field-year, and FSA ARC/PLC), but `organic` (3-year, 18%) is impossible inside 365 days by source arithmetic. Net persona profit was not runtime-probed.

## Evidence classes used

- `source-verified` — current source read directly in this pass.
- **Not used**: no `runtime-probed` claims, no `historical` claims used as current status.

## Documents

- [verification.md](verification.md) — method, symbol anchors, fixture, and what could not be proven.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-certification.md](stage-2-certification.md)
- [stage-3-records.md](stage-3-records.md)
- [stage-4-certified-sale.md](stage-4-certified-sale.md)
- [stage-5-ecosystem-credits.md](stage-5-ecosystem-credits.md)
- [stage-6-programs-and-filings.md](stage-6-programs-and-filings.md)
- [stage-7-profit.md](stage-7-profit.md)

