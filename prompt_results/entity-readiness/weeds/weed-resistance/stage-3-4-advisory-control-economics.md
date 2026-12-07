# Stages 3–4: Advisory separation, control decision and economics

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 3 — Advisory separation

`projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:1192-1227`) is a
multi-season projection that loops `resistanceFactorAfterSpray`. A full search of
`src/farmbench` finds **no production caller**: its only reference outside its
definition is its own internal call at `pests.ts:1218`.

This contradicts the prompt's "Resolved" note WD-02 ("projectResistanceTrajectory
reaches settlement via agronomy.ts#fieldMoaResistance and is not advisory-only").
The note conflates two things:
- The *resistance state* does reach settlement: `fieldMoaResistance` is used by
  the spray gate, pest quality and alerts (`agronomy.ts:617-726`, `1653`;
  `field-work-resistance.ts:31-34`).
- The *projection helper itself* is advisory-only and unused.

Verdict stage 3: **not fully functional as a published projection** — the
projection is dead code while the underlying state is live. Recorded as WR-02
(Medium). We do not credit the projection as settlement.

## Stage 4 — Control decision and economics

`weedToolDecision` (`application-constraints.ts:911-966`) chooses by stage and crop
geometry; callers `crop-operations.ts:1616` and
`spatial-nutrients-spray-health.ts:757`. `WEED_TOOL_ECONOMICS`
(`:1620-1630`) publishes weeder 800¢/ac·0.4 h, hoe 1,400¢/ac·0.6 h, herbicide
2,800¢/ac·0.1 h. Charges flow through `weedPassChargeCents` (`:1716-1727`) →
`weedCompletionCharges` (`agronomy.ts:770-812`) → Night settlement
(`agronomy.ts:2156-2169`), deduped by `weedChargeOrderTag`.

The resistance decision is wired into the *spray* booking
(`field-work-resistance.ts:256-268`) and the weed completion stamp
(`crop-operations.ts:1632-1667`), which emits a `WEED_RESISTANCE_STAMPED` notice
naming `manage_sprayer clean` as the enabling tool. The economic trade-off between
tool rungs and future resistance is not priced by the decision function; it only
reacts to the current stage.

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Projection | `projectResistanceTrajectory` (`pests.ts:1192-1227`) | source-verified |
| Production callers of projection | none (only `pests.ts:1218`, self) | source-verified |
| Resistance state used in production | `fieldMoaResistance` (`agronomy.ts:617-726`) | source-verified |
| Decision | `weedToolDecision` (`application-constraints.ts:911-966`) | source-verified |
| Economics | `WEED_TOOL_ECONOMICS` (`:1620-1630`) | source-verified |
| Charge/settlement | `agronomy.ts:770-812`, `2156-2169` | source-verified |
| Resistance notice | `crop-operations.ts:1646-1667` | source-verified |
