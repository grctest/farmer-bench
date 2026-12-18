# Ecosystem credit integrity — agent-readiness audit (re-audit)

Lens: ecosystem credit integrity; earning carbon, water-quality and biodiversity credits that
reflect real stewardship rather than paper enrollment. Persona: an AI agent running one
fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The loop is live end-to-end: enrollment mutates state and posts the
registry fee, verification is state-backed, credits settle through a typed ledger once key, term-end
expiry and auto-settlement run in two Night paths, and verified credits enter a NAV bucket that
takes the forced-liquidation haircut. Two High integrity gaps remain: verification accepts
agent-authored free-text operations-log entries as stewardship evidence, and `enroll_ecosystem_market`
skips the duplicate/stacking guards its sibling tool enforces. Permanence has no Night enforcement and
the per-acre credit-rate table is uncalibrated.

No runtime probe was run in this re-audit. Every claim below is **source-verified** or
**committed-artifact**; nothing is **runtime-probed**.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Records, credits, NAV and pending clawback are visible; no next action, and the observation slice emits stale/missing fields. |
| 2 | Enrollment | [02-enrollment.md](02-enrollment.md) | Two enrollment tools; the season tool is practice-gated and guarded, the advanced tool is not. |
| 3 | Accrual | [03-accrual.md](03-accrual.md) | Rate × acres × years × uncertainty; uncertainty is caller-declared and the rate table is uncalibrated. |
| 4 | Verification | [04-verification.md](04-verification.md) | Evidence resolves to a field and filed log entries, but those entries are self-authored and the claimed crop is never persisted or re-checked. |
| 5 | Permanence and expiry | [05-permanence-and-expiry.md](05-permanence-and-expiry.md) | Expiry and auto-settlement run in two Night passes; clawback is still tool-only, and the two passes disagree on price and conflict checks. |
| 6 | NAV | [06-nav.md](06-nav.md) | Verified unsettled credits enter the bucket at a 50% forced haircut; pending clawback is not netted and the paid registry fee is subtracted twice. |
| 7 | Profit | [07-profit.md](07-profit.md) | Cash follows verification and settlement; the persona's paired lens is an unlabeled traceability proxy, not an ecosystem-credit metric. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; this was a static audit by operator constraint);
**historical** = CHANGELOG/lat.md past change.

## Re-audit scope

- Prompt: `prompts/environmental-prompts/55-ecosystem-credit-integrity-farmer.md`.
- Design docs read: root `README.md`, and the non-test `lat.md` docs relevant to this lens
  (`marketing-channels.md`, `environmental-systems.md`, `community-welfare.md`, `validity.md`,
  `validity-evidence.md`, `tool-domains.md`, `tool-catalog.md`, `scoring.md`, `finance-night.md`,
  `compliance-trade.md`, `land-water.md`, `invariants.md`, `state-seams.md`, `catalog.md`,
  `catalog-loaders.md`, `precision-agronomy.md`), with the rest of `lat.md` searched for
  ecosystem/credit references.
- Code read: `src/farmbench/engine/ecosystem-markets.ts` in full, plus the ecosystem call sites in
  `engine/compliance.ts`, `engine/financial-lifecycle.ts`, `engine/finance-system.ts`,
  `engine/finance/lending-night.ts`, `engine/finance/lifecycle-night.ts`, `engine/ledger.ts`,
  `engine/scoring.ts`, `engine/operations-log.ts`, `engine/certifications.ts`, `engine/reputation.ts`,
  `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`,
  `engine/profit-opportunities.ts`, `engine/land-enterprises.ts`,
  `runner/lifecycle-drivers-environmental.ts`, and the registry files
  `tools/registry/advanced-systems.ts`, `tools/registry/programs.ts`, `tools/registry/records.ts`,
  `tools/registry/observability.ts`, `tools/registry/land-enterprises.ts`,
  `tools/registry/certification.ts`, `tools/input-schema-fallbacks.ts`.
- Constraints: no tests, no check chain, no 365-day simulation; only audit markdown in this folder
  was written.
