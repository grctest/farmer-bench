# Verification — Lady beetle (`lady_beetle`)

## Method

Direct reads of current `src/` and non-test `lat.md/`. No `bun test`, full check chain, live provider, or dispatcher probe (none authorized). Source findings formed before consulting prior reports.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 8 stage gates, all 4 current findings, all resolved items |
| committed-artifact | `CHANGELOG.md` remediation entry; provisional/source register rows |
| runtime-probed | None — runtime **not re-probed** |
| historical | Prior claims that no longer reproduce (resolved section only) |

## Cross-checks performed

- Profile (25–32): efficacy 0.35, 1,800¢/acre, 30 days, `['soybean_aphid']` confirmed → B-F1.
- `releaseBeneficials` cost math, cap, dated record, lot handling (119–206) confirmed.
- Live settlement path traced: `fieldPestSuppression` (440–452) → `cropRelevantBeneficialSuppression` (320–342) → `beneficialSuppression` (345–368) → `fieldPestQuality` (586–587, 1148). Stale "dead path" claim refuted.
- `beneficialFieldFactor` live in scouting (`field-work.ts:511`) and result view (260).
- `MIN_SUPPRESSION` private (66) → B-F3; `lat.md` line 55 → B-F4; handler drops `lotId` → B-F2.
- `activeBeneficialReleaseView` caller (`observe-alerts.ts:2079`) confirmed.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled/Repeatable: Pass with B-F1–B-F4 caveats. Economics: not verifiable.

## Bottom line

Technical support: **yes**, with four Low gaps. Economic viability: **not verifiable**. Overall verdict: **Partially functional**.
