# Stage 4 — Weighting change

**Question:** does changing a standing band actually change the advice weighting, not just the displayed text?

**Verdict: BROKEN — the band changes one sentence and an echoed number; no decision term is reweighted.**

## Documented intent

- Lens: "vary an advisor's standing to see whether the advice weighting actually changes the recommendation you act on" (prompt §2/§4).
- `lat.md/simulation.md:172–174`: published bands and coarse estimates are meant to inform decisions while hidden truth stays non-recoverable; `adviceObservation` derives its band from published parameters only.

## Source reality (static, source-verified)

- `STANDING_WEIGHT` (`src/farmbench/engine/advisories.ts:53–57`) has exactly two source references: its definition (53) and `const weight = STANDING_WEIGHT[standing]` (85).
- `weight` flows only into `qualifier` (86–91) and `standingWeight` (111). `lines` (92–105) depend on `cashBand(cashCents)` alone.
- Grep over `src/` for `standingWeight|appliedWeighting|STANDING_WEIGHT` finds:
  - `advisories.ts` (definition/return),
  - `info-advice.ts` (two echoes at 399 and 735),
  - `_astro/src/components/game/journal-panel.tsx#StandingChip` (501, renders `weight ×N`),
  - `src/_astro/tests/journal-panel.test.ts:36` (a UI fixture),
  - public barrels/manifest (publish-only).
- No occurrence in `src/farmbench/engine/**` settlement, `src/farmbench/engine/scheduler/**`, `tools/registry/field-work.ts`, `logistics.ts`, `markets.ts`, or `observability.ts#get_field_status`.
- Paid advice fidelity (`info-advice.ts:560–603`) is `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate`, independent of standing. Its `observation.errorBand` therefore does not move when the band changes.

**Net effect of a band change:** qualifier string changes (`weight 1.00` → `1.25` → `1.50`), `standing`/`appliedWeighting` fields change, `lines` stay identical for the same cash band, and any paid `observation`/price cap stays identical for the same source/topic/noise. There is no committed counterfactual.

## Live-caller chain (including callers)

- `advisorAdvice` ← `get_advice.invoke` (`info-advice.ts:384`) → echoes `appliedWeighting` (399/735) → UI `StandingChip` (`journal-panel.tsx:501`).
- `standingRating` ← `get_advice.invoke:379`, `get_standing.invoke:1423`.
- No caller of `appliedWeighting` exists in the engine or tool-dispatcher (terminal consumers above are display-only).

## Runtime probe

Per operator instruction, no fixed-seed dispatcher probe was executed. Runtime behavior was **not re-probed**; this verdict rests on the static symbol/caller evidence above. A static band change is achievable by mutating `state.finance` (cash/debt/line) between calls, but its only observable consequences are the string and numeric echo.

## What works / what is broken

- Works: band and weight are computed deterministically and published.
- Broken: the weighting is not applied to any line, fidelity band, price, threshold, work order or settlement; stage 4 fails.

## How to fix

Consume `standingWeight` in `src/farmbench/tools/registry/info-advice.ts#get_advice.invoke` by scaling a decision-relevant quantity on the staged/ delivered read (e.g. `capBps` at 334–337/747, or a spray/frost threshold published through `work-order-planning.ts`), and verify a band change alters a `get_field_status`-visible (`observability.ts:498`) outcome. Keep the published `appliedWeighting` equal to the value actually used.

See [F1](../findings-and-fixes.md#f1--high-standing-weight-never-changes-advice-a-decision-or-a-settlement).
