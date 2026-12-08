# Consequence audit — cherry orchard block (`cherry`, label Cherry orchard)

## Scope
One `cherry` perennial block: profile identity, `PERENNIAL-<fieldId>` NAV structure, care work,
harvest, fruit lot and removal. `cherry` is an engine block id in `PERENNIAL_PROFILES` and is
**absent** from catalog `CROP_IDS`; no annual plant path or catalog quote exists for it.

## Run identity (fixed evidence setup)
seed `42` (repeat 1/2/3), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for bearing/removal claims; even 730 cannot bear),
`realism_v1` only for weather seams. Runtime behaviour **not re-probed**: no test, lint,
typecheck, `lat check`, provider or dispatcher probe was run.

## Evidence classes
source-verified (`file:line`) · committed-artifact (none) · runtime-probed (none) · historical
(prompt premises, may be stale).

## Overall verdict
**Partially functional -> Partially functional** (enhancement pass re-verified the verdict; no finding was invalidated and new issues were added).

- **Technical support: partial.** Establishment, windowed paid prune/thin, factor arithmetic,
  harvest, sale, refusal/disposal, lien guard, removal and alerts have live callers. Two
  consequence seams are incomplete: `recordBlockSkippedYear` and
  `recordBlockDiseasePressure` have no live caller (`findings-and-fixes.md`). The enhancement
  pass adds three more gaps: sellable block structure (NEW-01), lien-guard bypass on removal
  (NEW-02) and a no-op thinning path (NEW-03).
- **Economic result: strongly negative in horizon.** `bearingAgeYears: 5`
  (`perennial-blocks.ts:141`); `harvestBlock` rejects `age < 5` with `NOT_BEARING`
  (`perennial-blocks.ts:863-864`). Age at year 0 is 1 and at year 1 is 2, so **neither a 365-day
  nor a 730-day run** can harvest or sell cherry fruit. `get_perennial_profiles` discloses
  `noMonetizationPath: true` (`registry/perennial-blocks.ts:495`).

## Enhancement pass
Re-derived from current source on 2026-12-08. Dispositions: **7 confirmed, 0 corrected, 0 invalidated, 5 new** (see `findings-and-fixes.md`). New High: the block's `PERENNIAL-<fieldId>` structure can be sold via `sell_structure` while the block stays live, after which removal throws on a zero-amount ledger posting. Runtime not re-probed.

## Coverage caveats
- Prompt premise "`ROTATION_PATHOGEN_HOST_GROUPS` has no `cherry`" is **stale**:
  `cherry: 'orchard_replant'` (`src/farmbench/engine/crop-quality.ts:1637`).
- Prompt premise "no disease state exists in `perennial-blocks.ts`" is **stale**:
  `diseasePressurePct` exists and is consumed (`perennial-blocks.ts:54-61,1297-1299`), though its
  in-season writer is uncalled.
- Cold chain is deliberately absent: fruit settles instant-sale at book value
  (`perennial-blocks.ts:280-284`).

## Files
`gate-01` … `gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
