# Predatory mite (`predatory_mite`) — entity readiness audit

- Prompt: `prompts/plan-prompt/beneficial-04-predatory-mite.md`
- Repo: `/workspace/farmer-bench` (TypeScript/Bun), audited `2026-12-18`
- Evidence basis: **source-first**. No runtime probe, no test run, no provider call. Nothing in
  this folder is **runtime-probed**.
- Fixed context recorded for any future probe (not executed here): seed `'1'`, ruleset
  `realism_v1`, opening scenario `standard` (canonical), difficulty `standard`, observability
  `full`, horizon `365` days / `1,460` ticks. The seed is recorded only so a later probe is
  comparable; no run was made, and every numeric statement below is either read directly from
  source or is **source-derived arithmetic** with its inputs cited.

## Entity identity as found

| Attribute | Prompt says | Current source | Verdict |
|---|---|---|---|
| id | `predatory_mite` | `predatory_mite` (`beneficials.ts#BENEFICIAL_PROFILES`) | match |
| name | Predatory mite | `Predatory mites` | match |
| efficacy | 0.25 | `0.25` | match |
| release price | 2,000¢ | `costCentsPerAcre: 2000` | match |
| persistence | 28 days | `persistenceDays: 28` | match |
| target pest | `gray_leaf_spot` | `targetPestIds: ['two_spotted_spider_mite']` | **mismatch (BEN-01)** |
| host crop implied | corn (`gray_leaf_spot.cropIds`) | soybean only (`two_spotted_spider_mite.cropIds`) | **mismatch (BEN-01)** |

The profile is internally coherent (a predatory mite suppressing a mite), but
`src/farmbench/catalog/source-register.ts` (the only provenance row for the efficacy band)
still says `'gray leaf spot releases on corn, central Iowa'`, and the prompt repeats that.
See BEN-01.

## Verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** The release tool is registered once, provider-visible,
  phase-gated `M/A/E`, schema-admitted, cap-enforced, priced per acre, persisted, observable and
  invariant-checked; `beneficialSuppression` reaches harvest settlement through
  `fieldPestSuppression` → `fieldPestQuality`. Against the prompt's stated `gray_leaf_spot` target
  the loop cannot start at all (release on corn returns `INCOMPATIBLE_BENEFICIAL`). Against the
  implemented target (`two_spotted_spider_mite` on soybean) the seam is live but has a repeatability
  blocker (BEN-02), a double-charge (BEN-03) and a silent destructive spray interaction (BEN-04).
- **Economic result: not established, and likely negative on the published bands.** With
  `two_spotted_spider_mite` (`maxYieldLossPct` 0.3) and efficacy 0.25, the maximum daily
  pest-quality recovery is `0.25 × 0.3 = 0.075` (`fieldPestQuality#withBeneficials`), and a
  2,000¢/acre release must recover that over a ~150-day season against a soybean ceiling of
  70 bu/ac × 1,150¢/bu = 80,500¢/acre. Even a full-window best case recovers roughly a few
  hundred to ~1,900¢/acre for one release (six releases ≈ 1,900–5,400¢) against
  2,000¢/acre per release. Source-derived arithmetic only; a paired fixed-seed run is required
  (BEN-10).

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-profile.md` | partial — profile/cap/floor load, target mismatch vs prompt and register |
| 2 | `stage-02-release-action-cost.md` | partial — exposed and priced, lot path double-charges and can dead-end |
| 3 | `stage-03-suppression-seam.md` | pass (path) — settlement seam live; `beneficialFieldFactor` is advisory only |
| 4 | `stage-04-pest-interaction.md` | partial / not re-probed — live for soybean spider mite; no path for `gray_leaf_spot` |
| 5 | `stage-05-expiry-repeatability.md` | partial — deterministic 28-day window mid-year; year-boundary clamp |
| 6 | `stage-06-observation-alerts.md` | partial — scout/observation/expiry alert present; several reads missing |
| 7 | `stage-07-failure-modes.md` | partial — specific non-destructive rejections, one sticky inventory trap |
| 8 | `stage-08-profit-invariants.md` | not verifiable (runtime) / economics not established |

Supporting documents:

- `findings-and-fixes.md` — every finding, ranked, with an exact fix and a positive and negative
  regression scenario.
- `verification.md` — what was checked, how, what remains unproven, and the current status of
  previously reported findings (BEN-M1…M4 and the prompt's claimed resolutions).

## Finding index

| ID | Severity | Title |
|---|---|---|
| BEN-01 | Medium | Profile target (`two_spotted_spider_mite`/soybean) contradicts prompt and `SOURCE_REGISTER` (`gray_leaf_spot`/corn) |
| BEN-02 | High | An exhausted (`quantity: 0`) beneficial lot permanently blocks every later release |
| BEN-03 | Medium | Release always charges per-acre cash and also consumes a per-each lot, with no inventory expense posting |
| BEN-04 | Medium | A broad-spectrum insecticide silently deletes paid releases with no result field or notice |
| BEN-05 | Low | `untilDay` is clamped to 365 and the window is same-year only, so late releases get fewer than 28 days and silently winter-kill |
| BEN-06 | Low | `activeBeneficialReleaseView` suppression is not the settlement suppression its doc comment claims |
| BEN-07 | Low | Release records persist no target/efficacy snapshot and expired records linger until the next release |
| BEN-08 | Low | Provider schema admits caller keys (e.g. `acres`) that `release_beneficials` silently ignores |
| BEN-09 | Low | Observability gaps: `get_field_status` omits releases, `MIN_SUPPRESSION`/provenance status are not published, cap rejection has no recovery detail |
| BEN-10 | Medium | Economic viability of the release is unproven and bounded arithmetic suggests it cannot pay back |

Severity scale used: **Critical** (core-loop blocker, state corruption, harness crash or money
mint), **High** (advertised capability dead, materially misleading, economically exploitable or
major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction),
**Low** (localized schema/document/helper drift).
