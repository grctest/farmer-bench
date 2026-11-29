# Findings and fixes — Weed seedbank

Re-audited 2026-11-28 against current `src/` at **HEAD `b170effb`** (prior pack: `b22a8a34`). All three weed entities share one source chain; findings below are re-derived from that chain. No `runtime-probed` claim is made.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 1 | 2 | 1 |

## WD-02 — Medium: `projectResistanceTrajectory` is a live settlement authority, not advisory-only

- **Status:** OPEN (documentation drift) (`source-verified`; prompt premise `historical`).
- **Evidence:** `engine/pests.ts#projectResistanceTrajectory:815` is called by `engine/agronomy.ts#fieldMoaResistance:332` to seed season-opening resistance from prior-year work orders. That factor reaches settlement (`agronomy.ts:1146`, capped 0.5), the spray gate (`tools/registry/field-work-resistance.ts`), observation and invariants. `lat.md/precision-agronomy.md:47` documents the live chain; the prompt still calls it advisory with 'no daily tick calls'.
- **Exact fix:** Correct the prompt prose to record the live caller chain and keep `pests.ts#projectResistanceTrajectory` as the single cross-season authority.
- **Positive regression:** A prior-year 3-pass same-mode history raises the season-opening factor and the next spray is refused at the resistance gate.
- **Negative regression:** A field with no prior spray history opens at resistance 0 and a legal spray passes.

## WD-03 — Low: `projectWeedSeedbank` has a live advisory reader but never reaches settlement

- **Status:** OPEN (documentation drift) (`source-verified`; prompt premise `historical`).
- **Evidence:** `engine/soil.ts#projectWeedSeedbank:1159-1206` is called by `tools/registry/observability.ts#weedRiskView:427` (three-season, no-control projection on `get_field_status`, explicitly `advisory` at `:446`). It writes no seedbank and posts no settlement: the live tick writer is `agronomy.ts:956` calling `advanceWeedSeedbank`. The prompt's 'no production caller' premise is stale; the projection boundary itself is correct.
- **Exact fix:** Record the helper as a live advisory reader with its exact call site, keep it out of settlement and assert it writes no state.
- **Positive regression:** `get_field_status` publishes a three-season projection plus weed/carryover alerts with `enablingTool: scout_field`.
- **Negative regression:** Calling `projectWeedSeedbank` leaves `field.weedSeedbank` and the ledger byte-identical.

## WD-04 — Low: weed-ladder costs are engine constants, not catalog-backed rows

- **Status:** OPEN (`source-verified`).
- **Evidence:** `engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` hardcodes 800/1,400/2,800¢/acre with 0.4/0.6/0.1 h; `weedPassChargeCents:1446-1451` and `agronomy.ts#weedCompletionCharges:434` derive the bill from it. `scout_field` publishes the same numbers. No catalog row/provenance backs them, so advice and settlement agree but the published price lacks catalog authority.
- **Exact fix:** Move the ladder into a validated catalog row read by both `weedToolEconomics` and `scout_field`, retaining engine constants as a documented fallback.
- **Positive regression:** A catalog tariff edit changes both scouting ladder and posted weed charge identically.
- **Negative regression:** A missing catalog row falls back to constants without crashing or repricing.

## WD-05 — Verdict-level: economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run. The whole-farm scripted-year baseline is a `committed-artifact`, not a per-entity weed margin. Source reads establish dynamics, gates and charge authorities but not a 365-day season that pays.
- **Exact fix:** With authorization, run fixed-seed (seed 3) 365-day dispatcher seasons per weed entity, before and after fixes, recording tool cost, yield/grade preserved, seedbank/carryover/resistance deltas and NAV; repeat a season for persistence.
- **Positive regression:** A reproducible season shows a measurable weed-attributable yield/NAV delta and balanced postings.
- **Negative regression:** An identical seed diverges, or a dead projection/disallowed tool produces a defect-driven margin.

## Now-fixed items (previously reported gaps resolved at HEAD `b170effb`)

- **`advanceWeedSeedbank` has a live Night writer** — `agronomy.ts:956` calls it with `days: 1 / AGRONOMY_TICKS_PER_DAY` on every field; formula matches the prompt. *(source-verified)*
- **Bounded 0..1 state** — `soil.ts#advanceWeedSeedbank:1135-1157` clamps and validates `days`; state is exposed through `get_field_status.weedRisk`. *(source-verified)*
- **`resistanceFactorAfterSpray` has two production callers** — `agronomy.ts:392` and `spatial-nutrients-spray-health.ts:861`. *(source-verified)*
- **Resistance is visible and gates spraying** — `tools/registry/field-work-resistance.ts` publishes `RESISTANCE_LIMIT`; `observe-alerts` raises building/limit alerts. *(source-verified)*
- **Weed state is validated at state boundaries** — `state/invariants.ts` / `invariants-extra.ts` validate carryover/resistance. *(source-verified)*
- **A label-based plant-back violation is recorded** — `compliance.ts:732,757` (`spray_plant_back`, 8,000¢) and `crop-operations.ts:641-649`. A residue-derived hard refusal still does not exist — see the herbicide-carryover pack. *(source-verified)*

## Verdict-level limitation

No dispatcher run, `bun test`, check chain or model provider was authorized. Source reads can establish mechanics, non-destructive gates and single-posting structure, but not a 365-day path reaching terminal state or per-entity profitability.
