# Welfare-premium farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an agent can earn the welfare premium by keeping care ledgers current, stocking humanely, handling husbandry gently, and transporting carefully through a 365-day dispatcher season. v4 re-derives every v3 finding against the current tree.

## Scope

- In scope: welfare scores/bands, care ledgers, housing and stocking bands, husbandry, transport premium, premium settlement, fixed-seed profit (`prompts/50-welfare-premium-farmer.md` §3).
- Out of scope: ration formulation, breeding for index, disease treatment, price timing, home life and succession (§5).

## Method

1. Read `prompts/50-welfare-premium-farmer.md` in full; read the v3 folder (`README.md`, `findings-and-fixes.md`, all seven stage docs); consulted v1/v2 only for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. v1/v2/v3 fixes were consulted and re-verified against current source, not copied. Every v3 `still-open`, `NEW` and `FIXED`-with-residual finding was re-opened in `src/`; every citation below was checked against the current file. No symbol is invented.
3. Runtime limit: no new fixed-seed dispatcher probe was run in this pass. Findings are source-verified and checked against the shipped v3 regression suites (`tests/unit/engine/v3-*`); no probe result is fabricated.

## Fresh bottom line

**Two v3 findings are now fixed, one is PARTIAL, six remain open; no NEW or REGRESSED defect was found.** WP-01 (High) is FIXED: `herdWelfare` now resolves `herd.housingId` to a housing kind and consumes `HOUSING_GUIDE_MATRIX[kind].welfareHousingPoints`, and the `ranging` branch is keyed to the resulting `housingScore >= 20` (`src/farmbench/engine/livestock-welfare.ts:98-108`). WP-04 is FIXED with a residual: `livestock-processing.ts:13-14,32,372` now imports the canonical `WELFARE_MINIMUM_STANDARD`/`welfarePremiumMultiplier`, though `livestock-health.ts:269` still hardcodes `PROCESSOR_WELFARE_MINIMUM = 50`. WP-06 is PARTIAL: the published profitability flags are verified bidirectionally against recomputed profit, but seed 1 is still unprofitable and no welfare-premium band exists.

**Still open:** care-ledger tasks still do not replenish feed/water reserves even though empty reserves now surface as `careStatus.reasons` (WP-02, partial); `send_to_processing` still uses a condition-only flat multiplier and skips the delivery floor (WP-03); `careDutyCoverage` still has no caller (WP-05); observation omits welfare band/premium/eligibility (WP-07); processor pickup still uses average `healthPct` as a welfare proxy (WP-08); and a stale dead-code comment survives in `housing-grazing.ts:2-7` (WP-09).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| WP-01 | High | FIXED | Housing-kind bands now feed the welfare score via `housingId`. |
| WP-02 | High | still-open (partial) | Empty reserves are now surfaced; ledger tasks still do not refill reserves. |
| WP-03 | Medium | still-open | `send_to_processing` still bypasses full transport/floor model. |
| WP-04 | Medium | FIXED (residual) | Premium constant single-sourced in processing; health module still literal 50. |
| WP-05 | Medium | still-open | `careDutyCoverage` still has no live caller or tool. |
| WP-06 | Medium | PARTIAL | Published flags verified bidirectionally; 2/3 profitable, seed 1 unprofitable, no welfare band. |
| WP-07 | Low | still-open | Welfare band/premium absent from observation. |
| WP-08 | Low | still-open | Processor pickup welfare input is still health proxy. |
| WP-09 | Low | still-open | Stale "no callers" comment in `housing-grazing.ts`. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Welfare scores, bands, care ages, neglect flags, floor |
| [stage-2-care-ledgers.md](stage-2-care-ledgers.md) | Task specs, duty coverage, neglect detection and recovery |
| [stage-3-housing-and-stocking.md](stage-3-housing-and-stocking.md) | Housing bands, capacity, stocking pressure |
| [stage-4-husbandry.md](stage-4-husbandry.md) | Discipline, dystocia, shearing, gentle procedures |
| [stage-5-transport.md](stage-5-transport.md) | Transport-welfare effect on sale premium |
| [stage-6-premium-settlement.md](stage-6-premium-settlement.md) | Multipliers, floor gating, band movement |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed reward versus cosmetic welfare |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and v3→v4 status |

## Severity legend

- **High** — breaks the core premium mechanism.
- **Medium** — premium partially realized or inconsistent across paths.
- **Low** — advisory/observability/documentation defect.
- Status: **FIXED** verified closed in current source/artifacts; **PARTIAL** sub-item closed but headline goal unmet; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
