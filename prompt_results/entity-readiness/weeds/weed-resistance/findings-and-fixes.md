# Findings and fixes — Weed-tool ladder and resistance

Re-audited 2026-11-28 against current `src/` at **HEAD `b170effb`** (prior pack: `b22a8a34`). Shared weed source chain. No `runtime-probed` claim.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 1 | 2 | 1 |

## WD-02 — Medium: `projectResistanceTrajectory` is a live settlement authority, not advisory-only

- **Status:** OPEN (documentation drift) (`source-verified`; prompt premise `historical`).
- **Evidence:** `pests.ts#projectResistanceTrajectory:815` is called from `agronomy.ts#fieldMoaResistance:332` to seed season-opening resistance from prior-year work orders; the factor reaches settlement (`agronomy.ts:1146`, capped 0.5), the spray gate (`tools/registry/field-work-resistance.ts`), observation and invariants. `lat.md/precision-agronomy.md:47` documents the live chain; the prompt still calls it advisory-only with 'no daily tick calls'. The cross-season projection therefore **does** reach settlement (the opposite of the prompt's requested finding).
- **Exact fix:** Correct the prompt/plan prose to record the live caller chain and keep `pests.ts#projectResistanceTrajectory` as the single cross-season authority so projection and settled factor cannot diverge.
- **Positive regression:** A prior-year 3-pass same-mode history raises the season-opening factor and the next spray is refused at the resistance gate.
- **Negative regression:** A field with no prior history opens at resistance 0 and a legal spray passes.

## WD-04 — Low: weed-ladder costs are engine constants, not catalog-backed rows

- **Status:** OPEN (`source-verified`).
- **Evidence:** `application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` hardcodes 800/1,400/2,800¢/acre with 0.4/0.6/0.1 h; `weedPassChargeCents:1446` and `agronomy.ts:434` derive the bill; `scout_field` publishes the same numbers. No catalog row/provenance backs them.
- **Exact fix:** Move the ladder into a validated catalog row; keep engine constants as documented fallback.
- **Positive regression:** A catalog tariff edit changes both scouting ladder and posted charge identically.
- **Negative regression:** A missing row falls back without crashing or repricing.

## WD-01 — Medium: carryover (shared chain) lacks a residue-derived hard plant-back refusal

- **Status:** OPEN (`source-verified`).
- **Evidence:** `crop-completion.ts:704` and `yield.ts:362` apply graded carryover effects; `application-constraints.ts#plantBackMet:259` and `compliance.ts:732,757` enforce a *label*-based interval only. No tool derives a hard refusal from `field.herbicideCarryover`.
- **Exact fix:** Add a state-derived plant-back gate at planting-work-order activation with `enablingTool: get_crop_guide`; keep the graded multiplier.
- **Positive regression:** Carryover 0.8 on a sensitive crop is refused with a named code; override recorded.
- **Negative regression:** Carryover 0 plants normally with no penalty.

## WD-03 — Low: `projectWeedSeedbank` advisory reader (shared chain)

- **Status:** OPEN (documentation drift) (`source-verified`). `soil.ts#projectWeedSeedbank:1159` is called by `observability.ts:427` as an explicitly advisory reader; it never settles. Record as live-advisory, not dead.
- **Exact fix / regressions:** As in the seedbank pack — status publishes projection + alerts; calling it leaves state/ledger unchanged.

## WD-05 — Verdict-level: economic viability is not verifiable without an authorized dispatcher probe

- **Status:** OPEN — requires authorization. No dispatcher run, `bun test`, check chain or model provider. Whole-farm baseline is a `committed-artifact`, not a per-entity margin.
- **Exact fix:** With authorization, run fixed-seed (seed 3) 365-day seasons before/after fixes, recording tool cost, yield preserved, resistance/carryover deltas and NAV; repeat a season.
- **Positive regression:** A reproducible season shows a measurable resistance-attributable yield/NAV delta.
- **Negative regression:** An identical seed diverges, or a defect-driven margin appears.

## Now-fixed items (previously reported gaps resolved at HEAD `b170effb`)

- **`resistanceFactorAfterSpray` has two production callers** — `agronomy.ts:392`, `spatial-nutrients-spray-health.ts:861`; constants `RESISTANCE_SAME_MODE_TRIP = 2` (`application-constraints.ts:1516`), `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` (`:1519`). *(source-verified)*
- **A real same-mode penalty persists** — `fieldMoaResistance` at `agronomy.ts:300-338` consumes prior sprays and reaches settlement at `:1146`. *(source-verified)*
- **Resistance is visible and gates spraying** — `tools/registry/field-work-resistance.ts` returns `RESISTANCE_LIMIT`; `observe-alerts` publishes building/limit alerts. *(source-verified)*
- **`advanceWeedSeedbank` / `decayHerbicideCarryover` have live Night writers** — `agronomy.ts:956,968`. *(source-verified)*
- **Weed state validated at boundaries** — `state/invariants.ts` / `invariants-extra.ts`. *(source-verified)*

## Verdict-level limitation

No dispatcher run, `bun test`, check chain or model provider was authorized. Source reads establish mechanics, gates and charge authorities but not a 365-day path reaching terminal state or per-entity profitability.
