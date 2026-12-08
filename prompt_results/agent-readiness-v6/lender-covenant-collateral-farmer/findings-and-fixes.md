# Findings and fixes - Lender-covenant and collateral farmer

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 2, Low 2.

## F-43-1 - Released collateral can never be pledged again

- Severity: **High**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/lender.ts#recordCollateralPledge` (`:640-651`), `#recordLienRelease` (`:767-783`), `#isCollateralPledged` (`:632-637`); `src/farmbench/tools/registry/finance-credit.ts:811-856`.
- Why: `recordLienRelease` appends a release marker but leaves the original
  `collateral_pledge:` marker. `recordCollateralPledge` returns early whenever
  the pledge marker exists, so after a payoff and release the asset can never be
  re-pledged. `pledge_collateral` still returns `OK` with `alreadyPledged: true`
  and writes a collateral value into `funds`, while `deriveCollateralFunds`
  drops it again because the release marker is present (`lender.ts:756-762`).
  The agent sees success but gains no borrowing capacity - a misleading,
  unrecoverable state on the persona's core credit-access loop.
- Exact fix: in `recordCollateralPledge`, treat a released pledge as unpledged
  (if `hasLienRelease`, remove the old pledge/release/payoff markers and append a
  fresh pledge), or key pledges by an epoch so a new pledge supersedes the
  release. Have the tool report the resulting lien status rather than a stale
  `alreadyPledged`.
- Positive regression: pledge -> payoff -> `release_lien` -> `pledge_collateral`
  restores the lien and the borrowing headroom.
- Negative regression: a second pledge without release still does not duplicate
  markers, and a pledged-but-unreleased asset still refuses sale.
- Re-verified: `recordCollateralPledge` still early-returns on the pledge marker (`lender.ts:640-651`), `recordLienRelease` keeps that marker and appends only `lien_release:` (`:767-783`), and `deriveCollateralFunds` skips released ids (`:756-762`). Downstream, `borrow_operating_line` computes headroom from `deriveCollateralFunds` (`finance.ts:366-369`) and `pledgedCollateralValueCents` also drops released ids (`credit.ts:841-857`), so the reported success yields no capacity (source-verified). Fix is valid as written.

## F-43-2 - Pending pledge markers are not idempotent

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/lender.ts#recordPendingPledge` (`:654-666`), `#pendingPledgeFor` (`:669-681`).
- Why: unlike `recordCollateralPledge` and `recordLienRelease`, it always
  appends `${pendingPrefix}${scheduledId}:${collateralId}`. A retried or
  duplicated settlement request accumulates identical markers, and
  `pendingPledgeFor` only ever returns the first, so the extra entries are
  hidden state that can never be resolved.
- Exact fix: return unchanged when the exact marker already exists.
- Positive regression: calling twice yields one marker.
- Negative regression: two different collateral ids for one scheduled id remain distinguishable (and should be refused upstream).
- Re-verified: `recordPendingPledge` still appends unconditionally (`lender.ts:654-666`) and `pendingPledgeFor` returns the first match (`:669-681`) (source-verified).

## F-43-3 - Frozen operating line has no recovery path

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/lender.ts#rolloverOperatingLine` (`:1126-1161`).
- Why: when the day-275 rollover fails, it appends `line_frozen:<year>` and
  shrinks `operatingLineCents` to `min(line, debt)`. No tool or Night path clears
  the marker or restores the line after the agent repays debt, cures covenants,
  or files a complete package. The persona can only wait for a future year, and
  the marker/notice are appended on every call on day 275 without an existence
  guard.
- Exact fix: add an unfreeze/reinstate path gated on cure + complete package +
  borrowing base (tool or Night), and guard the marker and notice with an
  `applications.includes(...)` check.
- Positive regression: after a cure and repayment, the line is restored to the priced limit.
- Negative regression: a still-breached farm stays frozen and does not get duplicate notices.
- Re-verified: `rolloverOperatingLine` still shrinks the line and writes `line_frozen:<year>` with no clear path (`lender.ts:1126-1161`; `line_frozen` has exactly one occurrence, the writer at `:1146`), so the unfreeze gap is confirmed. Correction to scope: the only caller is `lending-night.ts:179`, which runs on day 275 once per year, so the "appended on every call" duplicate-marker concern is not reachable in the current Night wiring; the existence guard is still cheap hardening (source-verified).

## F-43-4 - `debtToNav` is infinite when debt and NAV are both zero

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/lender.ts#covenantResults` (`:476-479`).
- Why: `inputs.navCents <= 0` forces `POSITIVE_INFINITY`, so a debt-free farm
  with zero NAV is reported as breaching `max_debt_to_nav`. The correct ratio
  when debt is zero is 0.
- Exact fix: return 0 when `debtCents === 0`; otherwise treat non-positive NAV
  with positive debt as a breach.
- Positive regression: debt 0, NAV 0 -> ratio 0, not breached.
- Negative regression: positive debt with non-positive NAV -> still breached.
- Re-verified: `inputs.navCents <= 0` still forces `POSITIVE_INFINITY` regardless of debt (`lender.ts:476-479`) (source-verified).

## F-43-5 - Stale remediation note: M-43-1 is not reproducible

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/lender.ts#eligibleCollateralFromState` (`:233-305`).
- Why: the note claims livestock and insured-crop collateral are hardcoded to
  zero. Current source computes `livestockWithIdCents` from tagged herds
  (`:254-259`) and `insuredGrowingCropCents` from active policies and growing
  acres (`:278-297`), and `collateralAdvanceCents` includes them via
  `eligibleCollateralCents` (`:313-335`).
- Exact fix: mark the remediation entry resolved with the owner symbols; no
  engine change.
- Positive regression: next audit does not re-report it.
- Negative regression: no behavior change (documentation only).
- Re-verified: `eligibleCollateralFromState` still computes `livestockWithIdCents` (`lender.ts:254-259`) and `insuredGrowingCropCents` (`:278-297`), and `collateralAdvanceCents` includes them via `eligibleCollateralCents` (`:313-335`) (source-verified).

## Enhancement pass summary

Re-derived against current source (no runtime; seed 42 / current ruleset / "standard diversified farm" / 365 days not executed).

| Finding | Disposition | Evidence |
|---|---|---|
| F-43-1 | Confirmed (High) | `lender.ts:640-651`, `:767-783`, `:756-762`; `finance.ts:366-369`; `credit.ts:841-857` |
| F-43-2 | Confirmed (Medium) | `lender.ts:654-666`, `:669-681` |
| F-43-3 | Corrected (core unfreeze defect confirmed; duplicate-marker sub-claim narrowed - single caller `lending-night.ts:179`) | `lender.ts:1126-1161`, `:1146` |
| F-43-4 | Confirmed (Low) | `lender.ts:476-479` |
| F-43-5 | Confirmed (Low) | `lender.ts:233-305`, `:313-335` |

Counts: 4 confirmed, 1 corrected, 0 invalidated, 0 new. No proposed fix was found to regress another consumer; F-43-1's fix and F-43-3's unfreeze path touch the same marker store and should be landed together under one lien-lifecycle owner.
