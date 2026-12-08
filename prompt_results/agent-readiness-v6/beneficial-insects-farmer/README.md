# Beneficial-insects farmer audit

Audit of the biological-control release seam: buy matched beneficials, persist them inside their window, and suppress named pest guilds without spraying.

## Overall verdict

**Partially functional.**

Verdict: original **Partially functional** -> enhanced **Partially functional** (unchanged).

- **Technical support:** `release_beneficials`, `manage_greenhouse action=beneficials`, the beneficial profiles and the pest-quality suppression path are registered and wired. Releases are paid, bounded, crop-gated and consumed by the agronomy quality product. The greenhouse release counter is recomputed on the Night pass, so it expires instead of growing forever.
- **Economic result:** not established. A release can be charged twice when a prepaid input lot is consumed (and a matching lot is consumed even without an explicit `lotId`), and the advisory suppression can claim a win for guilds with no pressure. No runtime result exists to prove profitability.

### Enhancement pass

Re-verified against current source: original 3 findings -> 2 confirmed, 1 corrected (IC-61-1 scope broadened), 0 invalidated, 1 new (NEW-01 Medium: an exhausted beneficial lot is left at zero quantity and blocks later lotId-less releases). Runtime not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).

## Evidence setup

- Seed: **42**
- Ruleset: **current ruleset** (`realism_v1` per docs)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed**. No dispatcher probe was authorized.

## Document index

| File | Scope |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Pest guilds, pressure, active releases, next tool |
| [stage-2-profiles.md](stage-2-profiles.md) | Profile discovery: targets, efficacy, cost, persistence |
| [stage-3-release.md](stage-3-release.md) | `release_beneficials` and greenhouse release |
| [stage-4-suppression.md](stage-4-suppression.md) | Suppression through quality and harvest |
| [stage-5-neutrality.md](stage-5-neutrality.md) | No-release, expiry and year rollover |
| [stage-6-spray-interplay.md](stage-6-spray-interplay.md) | Spray expiry and avoided costs |
| [stage-7-profit.md](stage-7-profit.md) | Timely, mistimed, repeated and omitted releases |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings and exact fixes |
| [verification.md](verification.md) | What was and was not verified |

## Current-note reconciliation

- `H-61-1` is resolved: `cropRelevantBeneficialSuppression` narrows to crop-relevant guilds and returns exactly 1 when there is no release (`src/farmbench/engine/beneficials.ts:335-357`).
- `M-61-2` is resolved: profiles and active release views are published (`src/farmbench/engine/beneficials.ts:24-57`, `250-279`).
- `M-61-3` is resolved: `releaseBeneficials` filters active releases before the cap (`src/farmbench/engine/beneficials.ts:152-158`).
- `L-61-2` is **not reproduced**: `advanceGreenhouseNight` recomputes `beneficialReleases` from active dated records (`src/farmbench/engine/greenhouse-climate.ts:402-471`).
- `M-61-1` remains in the advisory sense: the release response treats the profile's target list as active pressure, so it can report suppression below 1 without a present guild (`src/farmbench/tools/registry/field-work.ts:1756-1765`).
