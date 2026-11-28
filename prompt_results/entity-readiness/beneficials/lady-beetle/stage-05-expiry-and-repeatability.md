# Stage 5 — Expiry and repeatability (`lady_beetle`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| 30-day window from releasedDay | beneficials.ts#isActiveBeneficialRelease / release untilDay | source-verified | pass |
| strongest active efficacy drives suppression | beneficials.ts#beneficialSuppression | source-verified | pass |
| releases persist on field.beneficials | state/field-state.ts#BeneficialRelease | source-verified | pass |

## Complete trace

- **Expiry:** `isActiveBeneficialRelease` requires the same crop year and `releasedDay <= day <= untilDay` (`releasedDay + 30`, capped at 365). [source-verified]
- **Strength:** `beneficialSuppression` uses `Math.max` over active matching releases and floors with `Math.max(MIN_SUPPRESSION, 1 - efficacy)` — floored, not capped. [source-verified]
- **Persistence:** records live on `field.beneficials`; cap counts active records only, so a retired season does not lock the next one. [source-verified]

## Findings on this stage

**B-F3 — [Low] MIN_SUPPRESSION is not exported**

**Evidence (source-verified).** `beneficials.ts:66` declares `const MIN_SUPPRESSION = 0.4;` while `MAX_BENEFICIAL_RELEASES_PER_FIELD` is exported. An external verifier must restate the literal.

**Exact fix.** Change to `export const MIN_SUPPRESSION = 0.4;` and import it in assertion helpers.

**Regression — positive.** An import from `beneficials.ts` returns 0.4.

**Regression — negative.** A package-level API check no longer reports a missing export.


## Evidence accounting

- Source-verified: direct reads of current `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `tools/registry/field-work.ts`, `tick.ts`, `state/invariants.ts` and `lat.md/precision-agronomy.md`.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` biological-control remediation entry is dated context only.
- Historical: stale "suppression is read-only / live path dead" claim retained in `verification.md` as resolved.
