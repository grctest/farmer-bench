# Findings and fixes — Weed-tool ladder and resistance

Re-audited 2026-11-28 against current `src/`, catalog data and root docs. Every gap below was re-derived from source; published baselines and prior reports are `committed-artifact` / `historical`. No `runtime-probed` claim is made.

Scope: all 8 section-3 stages of the assigned prompt; the three weed entities share one verified source chain.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 2 | 1 |

## WF-D-01 — Medium: `projectResistanceTrajectory` is no longer advisory-only: it seeds settled resistance

- **Status:** OPEN (documentation drift) — the advertised 'advisory-only' boundary is false in current source.
- **Why / evidence:** `engine/pests.ts:815` defines `projectResistanceTrajectory`. `engine/agronomy.ts#fieldMoaResistance:333-338` calls it for prior-year same-mode uses; that factor is consumed at settlement (`agronomy.ts:1164`, capped 0.5 yield penalty), by the spray gate (`tools/registry/field-work-resistance.ts:31`, `RESISTANCE_LIMIT` at `:203-214`), by observation (`observe-alerts.ts`) and by invariants (`state/invariants.ts:500`). `lat.md/plan-prompts.md` and the resistance prompt still call it advisory with 'no daily tick calls'. `source-verified`; that premise is `historical`.
- **Exact fix:** Correct the prompt/plan prose to record the live caller chain and keep `pests.ts#projectResistanceTrajectory` as the single cross-season authority so projection and settled factor cannot diverge. (No prompt or `lat.md/` change was made by this audit.)
- **Positive regression:** A prior-year 3-pass same-mode history raises the season-opening factor and the next spray is refused at the 0.9 gate with `RESISTANCE_LIMIT`.
- **Negative regression:** A field with no prior spray history opens at resistance 0 and a legal spray passes the gate.

## WF-D-02 — Medium: Carryover residue changes settled yield but still has no hard plant-back refusal

- **Status:** OPEN — refined: label-based plant-back violation now exists, residue-based refusal does not.
- **Why / evidence:** `engine/soil.ts#decayHerbicideCarryover:1209-1225` (`daily = min(0.5, 0.02+OM%×0.006)`, `current×(1−daily)^days`) is live at `agronomy.ts:991`. The prompt's 'no planting gate consumes the residue' claim is largely confirmed: `crop-completion.ts:764` multiplies planting fitness by `1−0.15·clamp(carryover)` and `yield.ts:362` applies `1−0.1·clamp(carryover)`, so the residue changes settled yield. A label-based plant-back interval is recorded as a `spray_plant_back` violation at `registry-work-order-planting.ts:685-701`, but no tool returns a hard refusal derived from `field.herbicideCarryover`. `observability.ts:415-420` publishes `HERBICIDE_CARRYOVER_HIGH` with `enablingTool: get_crop_guide`.
- **Exact fix:** Add an explicit, state-derived plant-back gate at the planting work-order activation path that refuses (or requires an override for) a sensitive next crop when `field.herbicideCarryover` exceeds the published threshold, carrying `enablingTool: get_crop_guide`, and keep the existing graded yield multiplier.
- **Positive regression:** A field with carryover 0.8 planted to a sensitive crop is refused with a named code; an override is recorded and the yield multiplier still applies.
- **Negative regression:** Carryover 0 with the same crop plants normally and no penalty is booked.

## WF-D-03 — Low: `projectWeedSeedbank` has a live advisory reader but still never reaches settlement

- **Status:** OPEN (documentation drift) — projection boundary is correct; prompt premise is stale.
- **Why / evidence:** `engine/soil.ts#projectWeedSeedbank:1158-1206` is called by `tools/registry/observability.ts#weedRiskView:427-432` (three-season, no-control projection on `get_field_status`), so the prompt's 'no production caller' premise is stale. The helper writes no seedbank and posts no settlement: the live tick writer is `agronomy.ts:979` calling `advanceWeedSeedbank`. The read tool is explicitly `advisory:true` (`observability.ts:434`). `source-verified`.
- **Exact fix:** Record the helper as a live advisory reader with its exact call site, not as dead code; keep it out of settlement accounting and assert that it writes no state.
- **Positive regression:** `get_field_status` publishes a three-season projection plus `HERBICIDE_CARRYOVER_HIGH`/weed alerts with `enablingTool: scout_field`.
- **Negative regression:** Calling `projectWeedSeedbank` leaves `field.weedSeedbank` and the ledger byte-identical.

## WF-D-04 — Low: Weed-ladder costs are engine constants, not catalog-backed rows

- **Status:** OPEN — still true in current source.
- **Why / evidence:** `engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` hardcodes 800/1,400/2,800 cents per acre with 0.4/0.6/0.1 hours; `weedPassChargeCents:1446-1451` and `agronomy.ts#weedCompletionCharges:435` derive the bill from it. `scout_field` publishes the same numbers (`field-work.ts:624-626`). No catalog row or `provenance` entry backs them, so advice and settlement agree but the published price lacks catalog authority. `source-verified`.
- **Exact fix:** Move the ladder into a validated catalog row and have both `weedToolEconomics` and `scout_field` read it, retaining the engine constants only as a documented fallback.
- **Positive regression:** A catalog tariff edit changes both the scouting ladder and the posted weed charge identically.
- **Negative regression:** A missing catalog row falls back to the published constants without crashing or silently repricing.

## WF-D-05 — Verdict-level: Economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Why / evidence:** No dispatcher probe, `bun test`, check chain or model provider was run. The whole-farm scripted-year baseline in root `README.md` / `CHANGELOG.md` is a `committed-artifact`, not a per-entity weed margin. Source reads establish dynamics, gates and charge authorities but cannot prove a 365-day season pays.
- **Exact fix:** With authorization, run fixed-seed (seed 3) 365-day dispatcher seasons per weed entity, before and after fixes, recording tool cost, yield/grade preserved, seedbank/carryover/resistance deltas and NAV; repeat a second season to prove persistence.
- **Positive regression:** A reproducible season shows a measurable weed-attributable yield/NAV delta and balanced postings.
- **Negative regression:** An identical seed diverges, or a disallowed tool/dead projection produces a defect-driven margin.

## Now-fixed items (previously reported gaps resolved in current source)

These are **not** open findings; each was re-verified against current source and is listed with its live implementation so a stale report cannot re-raise it.

- **`advanceWeedSeedbank` has a live Night writer** — `engine/agronomy.ts:979` calls it with `days: 1 / AGRONOMY_TICKS_PER_DAY` on every field; the prompt's wiring question is satisfied. *(source-verified)*
- **`decayHerbicideCarryover` has a live Night writer** — `engine/agronomy.ts:991` calls it with field organic matter; `crop-operations.ts:806-808` stamps new residue on spray completion. *(source-verified)*
- **`resistanceFactorAfterSpray` has two production callers** — `engine/agronomy.ts:393` and `engine/spatial-nutrients-spray-health.ts:861`. *(source-verified)*
- **Carryover reaches settlement (graded consequence)** — `crop-completion.ts:764` planting fitness and `yield.ts:362` yield factor both consume `field.herbicideCarryover`. *(source-verified)*
- **Resistance is visible and gates spraying** — `tools/registry/field-work-resistance.ts:31,203-214` returns `RESISTANCE_LIMIT` at the 0.9 gate; `observability.ts:402-413` publishes building/limit alerts. *(source-verified)*
- **A label-based plant-back violation is recorded** — `tools/registry-work-order-planting.ts:685-701` flags `spray_plant_back`; this is refinement of WF-D-02, not a residue-driven refusal. *(source-verified)*
- **Weed state is validated at state boundaries** — `engine/state/invariants.ts:500-502` and `invariants-foundation.ts` validate carryover/resistance. *(source-verified)*

## Verdict-level limitation

No operator authorization was given for a live dispatcher run, `bun test`, the full check chain or a model provider. Source reads can establish mechanics, non-destructive gates and single-posting structure, but cannot prove a 365-day path reaches terminal state or that the entity is profitable. The whole-farm scripted-year baseline in `README.md` / `CHANGELOG.md` is a `committed-artifact`, not a per-entity margin.
