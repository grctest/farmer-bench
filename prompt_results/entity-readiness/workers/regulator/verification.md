# Regulator verification

## Fixed evidence setup

- Seed: `42`
- Ruleset: `realism_v1` (the only ruleset)
- Opening scenario: canonical standard opening (`CANONICAL_OPENING_ID`, empty seed)
- Horizon: 365 days / 1,460 ticks
- Runtime: **not re-probed** - no dispatcher probe, model call or test suite was run in this unattended batch.

## Method

Source-only audit: read the full non-test `lat.md/` corpus, root `README.md`/`CHANGELOG.md`, then traced `TOOL_REGISTRY` -> schema/availability -> handler -> engine mutation -> Night caller -> observation -> invariants for the regulator counterparty. `rg` is not installed in this environment, so the built-in grep tool was used over `src/` and `tests/`.

## Verified (source-verified)

- `COUNTERPARTY.regulator` exists (`reputation.ts:37`) and is pre-seeded at opening (`scenario.ts:806-810`).
- Score is persisted, bounded 0..100, banded and clamped (`reputation.ts:71,83-85,99-106,544-550`; invariant `invariants-community.ts:195-228`).
- Violation hits are -12 severe / -4 otherwise on the regulator key (`reputation.ts:289-312`).
- Live writers: filing sweep (`compliance.ts:438-442`), filing audit (`:558`), inspection lottery (`compliance-night.ts:110-112`), MMP late update (`compliance.ts:698-703`).
- The inspection lottery is wired in the Night composer (`finance-system.ts:187`) and the filing sweep in the lending tail (`lending-night.ts:123`).
- Regulator standing prices every buyer through `regulatorComplianceFactor` (`buyer-standing.ts:86-95,123-148`), exactly 1 at the neutral score.
- Standing is observed every round (`observe-views.ts:5159`; `observe.ts:2430-2437,3880-3882`) and readable via `get_reputation` (`community.ts:413-482`).
- `file_report`'s provider/dispatch schema omits `report_type` (REG-04): `registry.ts:804`, `input-schema-fallbacks.ts:1216,1417`.
- Zero-penalty filing requirements never apply a reputation hit (REG-05): `compliance.ts:369-378`.
- No positive regulator adjustment exists (REG-06): grep over all `adjustReputation`/`recordViolationReputation` callers.
- `violationMarks` is persisted but undeclared and unvalidated (REG-07): `reputation.ts:56-63,303-311`.
- Regulator standing has no NAV bucket (`reputation.ts:7`; `scoring.ts#environmentalQualityBreakdown`).

## Not verified

- Any runtime success of `get_reputation`/`file_report` on a live 365-day dispatcher run.
- Economic materiality of the ±1.25% regulator term factor across a season.
- A second-season run showing carried standing (structural persistence only was verified in source).

## Queries used

- grep tool: `regulator` over `src/**/*.ts` (61 matches reviewed).
- grep: `recordViolationReputation|recordViolation|regulatorComplianceFactor|regulatorStandingView` over `src/farmbench`.
- grep: `createReputationState`, `file_report`, `report_type`, `reputationHit`, `inspectionLotteryNight|sweepComplianceFilings`, `regulator` over `tests/`.
- Direct reads: `reputation.ts`, `buyer-standing.ts`, `compliance.ts` (280-1100), `compliance-night.ts`, `observe-views.ts` (5120-5174, 4728-4756), `observe.ts` (2410-2450, 3860-3900), `community.ts` (380-510), `invariants-community.ts`, `scenario.ts` (780-828), `compliance-system.ts` (53-280), `compliance.ts` tool registry (400-660), `registry.ts` (535-960, 1040-1095), `input-schema-fallbacks.ts` (common keys, fallback helpers), `marketing-contracts.ts` (160-240), `market-channels.ts` (110-180, 400-460), `observe-alerts.ts` (740-840), `crop-operations.ts` (1270-1320), `work-order-label-checks.ts` (180-220), `enh-slice-17.test.ts` (400-520), `final-workers-workers.test.ts` (130-200).

## Evidence-class summary

- source-verified: all material claims in this pack.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: prior audit documents were read only to recover finding ids; each was re-checked against current source (REG-02 now resolved; REG-01 partly addressed; REG-03 still present).

## Environment limitations

None encountered: the workspace mount was readable throughout (no EIO).

## Verdict

Technical support: **Partially functional** (High: REG-04). Economic result: **Not verifiable** from source alone.
