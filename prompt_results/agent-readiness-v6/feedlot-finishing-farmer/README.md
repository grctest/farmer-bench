# Feedlot finishing farmer (bought-in feeders only) — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** feeder defaults and sale gate resolved; finishing herd can still calve (F103-01). **Still open:** F103-01 High; F103-02 Medium; F103-03 Medium. **Resolved since prior audit:** wave-1 defaults, livestockSaleGate, removeHeadAndValue.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Purchase age/weight defaults, gain math, ration completeness and a single sale gate are live. The no-calving scope is violated because `feedlot` is breedable, ration-switch loss does not reduce gain, and a caller-declared feed phase still controls the age-derived phase discount (F103-01/02/03). **Technical support:** partial — 1 High, 2 Medium; prior wave-1 items resolved. **Economic viability:** **Not verifiable** — no authorized fixed-seed run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28); prior folder authored at `b22a8a34`. Every finding/status re-opened at current HEAD.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)` — recorded parameters only; no season executed.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = `lat.md`/CHANGELOG (dated). **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Feeder identity | Valid age + `FEEDLOT_PURCHASE_WEIGHT_KG` live | source-verified | none (wave-1 fix) |
| 2. Gain math | Ration/FCR drive liveweight; switch loss health-only | source-verified | F103-02 |
| 3. Ration discipline | Completeness live; switch penalty health-only; caller phase | source-verified | F103-02, F103-03 |
| 4. Sale gates | One state-derived gate across outlets | source-verified | none |
| 5. No calving branch | Feedlot breedable → calving path | source-verified | F103-01 |

## Open findings

- **F103-01 (High)** — `breedable('feedlot')` and `breedingSpeciesForHerd('feedlot')` both return `'cow'`; no `FEEDLOT_NOT_BREEDABLE` guard, so bought-in finishers can calve and earn a weaned-calf premium.
- **F103-02 (Medium)** — `rationSwitchPenalty` adds `healthPenaltyPerDay:0.6` only to `healthPenalty`, leaving `gainMultiplier` untouched during the 7-day acidosis window.
- **F103-03 (Medium)** — `manage_livestock action=feed` still persists a caller-declared `phase`; the nightly phase discount trusts that label, so a convenient/omitted phase can avoid the age-derived discount. (A recorded `phaseGainFactor` has no live consumer.)

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Wave-1 feeder defaults live: `buyLivestock` stamps a valid purchase age; `FEEDLOT_PURCHASE_WEIGHT_KG = 380` (`livestock-growth.ts:45`).
- A single `livestockSaleGate` enforces standstill/quarantine/withdrawal/movement certificate across outlets (`lat.md/remediation-state.md`, source-verified).
- `removeHeadAndValue` (`livestock-value.ts`) caps write-downs at book value with a balance assertion, closing a prior value-mint path at the sale leg.

Full traces: `stage-1-feeder-identity.md` … `stage-5-no-calving-branch.md`, `findings-and-fixes.md`, `verification.md`.