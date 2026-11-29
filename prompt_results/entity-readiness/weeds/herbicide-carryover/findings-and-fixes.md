# Findings and fixes — Herbicide carryover

Re-audited 2026-11-28 against current `src/` at **HEAD `b170effb`** (prior pack: `b22a8a34`). All three weed entities share one source chain; findings are re-derived from it. No `runtime-probed` claim.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 2 | 1 |

## WD-01 — Medium: carryover changes settled yield but still has no hard, residue-derived plant-back refusal

- **Status:** OPEN (`source-verified`).
- **Evidence:** `soil.ts#decayHerbicideCarryover:1210-1225` lives at `agronomy.ts:968`. The prompt's 'no planting gate consumes the residue' claim is largely confirmed: `crop-completion.ts:704` multiplies planting fitness by `1−0.15·clamp(carryover)` and `yield.ts:362` applies `1−0.1·clamp(carryover)` — so the residue changes settled yield. A label-based interval exists (`application-constraints.ts#plantBackMet:259`, checked `:434`/`:1369`; `compliance.ts:732,757` records `spray_plant_back`; `crop-operations.ts:641-649` stamps `plantBackUntilDay`), but no tool returns a hard refusal derived from `field.herbicideCarryover`. `observability.ts` publishes `HERBICIDE_CARRYOVER_HIGH` with `enablingTool: get_crop_guide`.
- **Exact fix:** Add a state-derived plant-back gate at the planting work-order activation path that refuses (or requires an override for) a sensitive next crop when `field.herbicideCarryover` exceeds the published threshold, carrying `enablingTool: get_crop_guide`; keep the graded yield multiplier.
- **Positive regression:** A field with carryover 0.8 planted to a sensitive crop is refused with a named code; an override is recorded and the yield multiplier still applies.
- **Negative regression:** Carryover 0 with the same crop plants normally and no penalty is booked.

## WD-02 — Medium: `projectResistanceTrajectory` is a live settlement authority, not advisory-only

- **Status:** OPEN (documentation drift) (`source-verified`; premise `historical`).
- **Evidence:** `pests.ts#projectResistanceTrajectory:815` is called by `agronomy.ts#fieldMoaResistance:332` and reaches settlement (`:1146`), the spray gate and observation. `lat.md/precision-agronomy.md:47` documents the live chain.
- **Exact fix:** Correct the prompt prose and keep one cross-season authority.
- **Positive regression:** Prior-year same-mode history raises opening resistance and refuses the next spray.
- **Negative regression:** No prior history opens at resistance 0 and a legal spray passes.

## WD-03 — Low: `projectWeedSeedbank` advisory reader (shared chain)

- **Status:** OPEN (documentation drift) (`source-verified`).
- **Evidence:** `soil.ts#projectWeedSeedbank:1159` is called by `observability.ts#:427` as an explicitly advisory reader on `get_field_status`; it writes no state and posts no settlement.
- **Exact fix:** Record as a live advisory reader; keep out of settlement.
- **Positive regression:** Status publishes the projection plus alerts with `enablingTool: scout_field`.
- **Negative regression:** Calling it leaves seedbank and ledger unchanged.

## WD-04 — Low: weed-ladder costs are engine constants, not catalog-backed rows

- **Status:** OPEN (`source-verified`).
- **Evidence:** `application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` hardcodes 800/1,400/2,800¢/acre with 0.4/0.6/0.1 h; `weedPassChargeCents:1446` and `agronomy.ts:434` derive the bill. No catalog row backs it.
- **Exact fix:** Move the ladder into a validated catalog row; keep constants as fallback.
- **Positive regression:** A catalog tariff edit changes both scouting and posted charge identically.
- **Negative regression:** A missing row falls back without crashing or repricing.

## WD-05 — Verdict-level: economic viability is not verifiable without an authorized dispatcher probe

- **Status:** OPEN — requires authorization. No dispatcher run, `bun test`, check chain or model provider. Whole-farm baseline is a `committed-artifact`, not a per-entity margin.
- **Exact fix:** With authorization, run fixed-seed (seed 3) 365-day seasons per entity before/after fixes, recording tool cost, yield preserved, carryover/resistance deltas and NAV; repeat a season for persistence.
- **Positive regression:** A reproducible season shows a measurable carryover-attributable yield/NAV delta and balanced postings.
- **Negative regression:** An identical seed diverges, or a defect-driven margin appears.

## Now-fixed items (previously reported gaps resolved at HEAD `b170effb`)

- **`decayHerbicideCarryover` has a live Night writer** — `agronomy.ts:968` passes field organic matter; formula matches the prompt. *(source-verified)*
- **New residue is stamped on spray completion** — `crop-operations.ts` writes carryover from the spray product. *(source-verified)*
- **Carryover reaches settlement (graded)** — `crop-completion.ts:704` planting fitness and `yield.ts:362` yield factor. *(source-verified)*
- **A label-based plant-back violation is recorded** — `compliance.ts:732,757` and `crop-operations.ts:641-649`; this refines WD-01 rather than resolving a residue-driven refusal. *(source-verified)*
- **`advanceWeedSeedbank` / `resistanceFactorAfterSpray` have live writers** — `agronomy.ts:956,392`; `spatial-nutrients-spray-health.ts:861`. *(source-verified)*
- **Weed state validated at boundaries** — `state/invariants.ts` / `invariants-extra.ts`. *(source-verified)*

## Verdict-level limitation

No dispatcher run, `bun test`, check chain or model provider was authorized. Source reads establish mechanics and graded consequences but cannot prove a 365-day path reaches terminal state or per-entity profitability.
