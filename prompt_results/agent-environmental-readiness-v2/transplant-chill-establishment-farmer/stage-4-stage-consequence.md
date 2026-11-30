# Stage 4 — Stage consequence

**Verdict: Fully wired — the persisted bonus reaches stand quality, yield and grade.**

## Design intent

`lat.md/crops.md#Yield and harvest` says harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality`, with population/establishment factors applied.

## What works

- [source-verified] `applyCropWorkOrderCompletion` reads `field.establishmentBonusPct ?? field.transplantBonusPct` into `establishmentBonusPct(...)` (`crop-completion.ts:850-854`) and then strips the spent stamp from the field (`:1050-1052`), so the bonus cannot be collected twice.
- [source-verified] `establishmentBonusPct` feeds the settlement that builds `cropStand` and `yieldPotentialPerAcre` (`crop-completion.ts:864-874`, `:1030-1064`); `yield.ts#yieldPotential` and `crop-completion-harvest.ts` carry it to grade and lot value.
- [source-verified] `computeNav` (`scoring.ts:757`) values the resulting lots, so a chill-reduced bonus lowers NAV.

## What is broken or missing for the agent

- [source-verified] The published bonus range is tiny: 1.5–2.5% × factor (0.9–1), so a severe chill changes realised yield by at most ~0.25 percentage points (`transplants.ts:22,30,38` × `:198-203`). This is a calibration observation, not a wiring defect (T-04, low).

## How to fix

- If the lens needs a material chill penalty, widen the per-crop `establishmentBonusPct` band or add a separate cold-establishment survival curve; keep the invariant cap in sync.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Population reaches yield via the completion path; population/bonus conflation (Low) remains open.
