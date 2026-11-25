# Findings and fixes — ecosystem-credit-integrity farmer

Original source-verified audit of the ecosystem-credit loop. Every section-4 symbol was opened in current source and its callers traced across `src/`, tool schemas, settlement/ledger, NAV and driver registration. No live provider; profit evidence from the committed reference baseline.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| E-01 | Medium | Published reference/driver verifies with self-asserted `practiceVerified:true` and no evidence, bypassing the live integrity gate; no steward-vs-paper counterfactual. | 4, 7 |
| E-02 | Medium | Enrollment only warns (`pendingEvidence`) about missing practice evidence/acreage mismatch and still charges the fee; paper-only claims are rejected later rather than refused. | 2 |
| E-03 | Low | `enroll_ecosystem_market_season` has no fallback-schema entry (programId/practice not expressible); NAV booked cents absent from observation. | 1 |
| E-04 | Low | `measurementUncertaintyPct` remains a caller override at enrollment/legacy verify; `nitrogen` rate has no catalog program; `reversalPct` is caller-supplied with no state-driven reversal detector. | 3, 5 |

Severity counts: Medium 2, Low 2. No Critical/High/Medium-High findings.

---

## E-01 — Medium — reference bypasses the integrity gate

- **Evidence:** `verifiedEcosystemState` (`src/farmbench/runner/scripted.ts:978-1008`) calls `verifyEcosystemCredits` with `practiceVerified:true`, no `evidence` (`:997-1003`); `credit_response` driver only sets `shockFrequencyMultiplier` (`runner/lifecycle-drivers.ts:707-712`). The live agent tool uses `verifyEcosystemCreditsFromState` (`tools/registry/advanced-systems.ts:1433-1441`).
- **Why it blocks:** the published `energy_biogas_ecosystem_credits` band and `credit_response` scenario prove payment/NAV sensitivity, not that real stewardship is required; the central lens is unproven by published evidence even though the live gate is correct.
- **Fix:** route the scripted verification through `verifyEcosystemCreditsFromState` using filed operations-log actions from the driver's own planting; add a seed-locked steward-vs-paper counterfactual via `compareArchivedOutcomes`.

## E-02 — Medium — enrollment evidence is warning-only

- **Evidence:** `enroll_ecosystem_market` blocks only `no_field`/`unknown_field` (`advanced-systems.ts:1304-1313`); `ecosystemFieldPracticeEligible` reasons are returned as `pendingEvidence` (`:1390-1392`) while the fee is charged (`:1354-1373`).
- **Fix:** make missing agent-filed practice evidence and `acres > field.acres` hard `FIELD_PRACTICE_INELIGIBLE` rejections with `enablingTool:'file_log_entry'`; keep `pendingEvidence` for legitimately post-enrollment evidence only.

## E-03 — Low — schema/observation gaps

- **Evidence:** `input-schema-fallbacks.json` has no `enroll_ecosystem_market_season` entry; `buildObservationContext.externalities.ecosystemCredits` is a count only (`observe-views.ts:932`).
- **Fix:** add the fallback entry and publish `ecosystemNavCents` in observation.

## E-04 — Low — caller-controlled uncertainty / unreachable rate / caller reversal

- **Evidence:** `measurementUncertaintyPct` accepted at enrollment (`advanced-systems.ts:1329-1337`) and stored (`ecosystem-markets.ts:161-164`); `nitrogen` rate (`:28`) has no catalog program; `reversalPct` is `numberArg(input,'reversalPct',0)` at `tools/registry/programs.ts:853`.
- **Fix:** derive uncertainty from program measurement + seeded draw; populate/remove `nitrogen`; derive reversal from field state in a Night detector.

## Resolved since the prior audit (verified in current source)

- Verification is state-backed: `verify_ecosystem_credits` calls `verifyEcosystemCreditsFromState` (`advanced-systems.ts:1433`), which enforces field/logged-action/practice evidence and one verification per crop year via the now-live `verifyEcosystemCreditsForYear` (`ecosystem-markets.ts:296,368`).
- Enrollment binds to a real field with acreage checks and charges a registry fee (`advanced-systems.ts:1287-1373`; `ecosystem-markets.ts:206-240`).
- NAV carry is live and reconciled: bucket in `scoring.ts:125,438,517` with holding/liquidation haircuts (`:579,607`); `ecosystemNavCents` no longer display-only.
- `loggedActions`, `recordId`, `cancel_ecosystem_enrollment.reversalPct` are all expressible in `input-schema-fallbacks.json`; the old schema gap is closed.
- Permanence clawback is live with a real cash/fines posting and reputation hit (`tools/registry/programs.ts:849-904`); nightly expiry auto-settles verified credits (`ecosystem-markets.ts:471-548`, called at `compliance.ts:250`).
- The 1-year season contract makes expiry/settlement reachable in 365 days; `honour_land_enterprise_duty` now has a tool; ecosystem observation slice and contract-end alerts exist.
- Seeds 2–3 of the reference year are profitable (seed 1 unprofitable by design), so the old blanket "no profitable seed" claim is outdated.

## Recommended fix order

1. E-01 — make the published band/driver exercise the live evidence gate and publish a steward-vs-paper counterfactual.
2. E-02 — enforce practice evidence and acreage at enrollment.
3. E-03 — close the season-enrollment schema and observation-value gaps.
4. E-04 — remove caller-controlled uncertainty/reversal and the unreachable rate.
