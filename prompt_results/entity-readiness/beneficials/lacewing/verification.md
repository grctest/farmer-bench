# Verification — Lacewing (`lacewing`)

## Method

Direct reads of current `src/` and non-test `lat.md/`. No `bun test`, full check chain, live provider, or dispatcher probe (none authorized). Findings re-derived from source first.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 8 stage gates, all 8 current findings, all resolved/reclassified items |
| committed-artifact | `CHANGELOG.md`; provisional/source-register rows backing efficacy bands |
| runtime-probed | None — runtime **not re-probed** |
| historical | Prior claims that no longer reproduce (resolved section only) |

## Cross-checks performed

- Profile (33–40): efficacy 0.3, 2,200¢/acre, 35 days, `['soybean_aphid','corn_rootworm']`.
- `releaseBeneficials` (119–206) charge/cap/record/lot handling confirmed; tool drops `lotId` (`field-work.ts:1348–1364`), schema row parsed (no `lotId`), no `beneficial:*` product in catalog → BEN-02.
- Live settlement path traced to `fieldPestQuality` (1148); stale "dead path" claim refuted.
- `beneficialProvenanceId` no callers (grep) → BEN-07; `lat.md:55` → BEN-05.
- `scout_field` result lacks `beneficialReleases` (645–692) while `observe-alerts.ts:2079` adds it → BEN-04.
- `MIN_SUPPRESSION` private (66) → BEN-03; description/result mismatch → BEN-09; per-acre basis disclosed in `observe.ts:304` → BEN-01 reclassified Low.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled: Pass with BEN-02/04/07 caveats. Repeatable: Pass with BEN-06 caveat. Economics: not verifiable.

## Bottom line

Technical support: **partial** (BEN-02 High, two Mediums, five Lows). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.
