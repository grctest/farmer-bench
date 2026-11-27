# Moisture-shrink-drying farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales/valuation strategy** — measure harvest moisture, choose dry-versus-wet, and reconcile shrink and drying charges against the bushels and cash actually received — can run a 365-day season through FarmBench's public tool surface. The persona ignores general fertility, livestock and home life: moisture-to-money transmission is the whole edge. This is an original v2 re-derivation from current source, not a copy of the v1 audit in `agent-sales-readiness/14-moisture-shrink-drying-farmer/`.

## Scope and method

- Grounded in `README.md` and the non-test docs, especially [[lat.md/enterprise-economics]], [[lat.md/catalog-domains#Products, markets, and finance]], [[lat.md/crops#Yield and harvest]], [[lat.md/marketing-channels#Elevator and freight]], [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/validity-evidence#Baselines]].
- Opened every section-4 symbol and traced all callers: `elevatorScaleShrink`, `elevatorDryingFeeCents`, `grainGradeAfterDrying`, `estimateDrying`, `moistureDiscountCents`, `drydownMoisture`, `buildSettlementTicket`, plus observation and schema fallbacks.
- No live model provider was invoked. The fixed-seed (`--seed 1`) probe failed three times with injected `EIO reading ...` errors (then a shell-level `Input/output error`), so no runtime value is invented; evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Probe unreproducibility is F-07.

## Verdict

**Partially ready.** Shrink and drying fees genuinely take money out of a wet-lot sale and are observable before commitment; drying regrades lots and the paid-drying credit now prevents double-charging. The single most important remaining gap is that the **published moisture-discount helpers are advisory-only**: `moistureDiscountCents`/`drydownMoisture` are reachable only through a preview that is echoed in result data, while actual cash uses a different buyer per-point moisture discount and the elevator drying fee, so an agent following the docs prices a wet lot with the wrong formula.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lot moisture, shrink/drying terms and mycotoxin preview are observed; `inspect` is untyped. |
| 2. Harvest moisture | [stage-2-harvest-moisture.md](stage-2-harvest-moisture.md) | Harvest moisture and `drydownMoisture` projection are real; projection never sets cash. |
| 3. Published discount helpers | [stage-3-published-discount-helpers.md](stage-3-published-discount-helpers.md) | `moistureDiscountCents` reachable only as a diagnostic preview, not in settlement. |
| 4. Drying decision | [stage-4-drying-decision.md](stage-4-drying-decision.md) | `estimateDrying`/`dry_batch` mutate moisture, grade, value and paid-drying credit. |
| 5. Shrink and fees | [stage-5-shrink-and-fees.md](stage-5-shrink-and-fees.md) | **Fixed:** shrink bushels and drying cents reach cash on live sale paths. |
| 6. Ticket reconciliation | [stage-6-ticket-reconciliation.md](stage-6-ticket-reconciliation.md) | Ticket prints deductions but cash uses a parallel `sellSpotLot` path; `inspect` gate is untyped. |
| 7. Dry-versus-wet choice | [stage-7-dry-versus-wet-choice.md](stage-7-dry-versus-wet-choice.md) | Both routes settle real cash; no published counterfactual nets the drying cost. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Haircut/deductions land in cash; no seed profitable, prose drifts from artifact. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-07, resolved-since-v1 list and fix order. |

## Cross-cutting facts

- Fee chain: `elevatorDryingFeeCents` (`src/farmbench/engine/elevator.ts:175-205`) and `elevatorScaleShrink` (`:217-250`) are called by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:353,369`) and `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:963,969`) and forward settlement (`src/farmbench/engine/marketing-contracts.ts:1000-1027`). [[lat.md/marketing-channels#Elevator and freight]]
- Advisory helpers: `moistureDiscountCents` (`src/farmbench/engine/harvest.ts:105-128`) and `drydownMoisture` (`:60-82`) are called only by `moistureSettlementPreview` (`:472-488`), whose live callers are `observe-views.ts:349` (observation) and `logistics.ts:1161` (result data at `:1334-1340`). Live cash instead uses `buyer.moistureDiscountCentsPerPoint` at `src/farmbench/engine/elevator.ts:488`.
- Drying: `dryGrainLot` (`src/farmbench/engine/drying.ts:331-370`) calls `estimateDrying` (`:345`), writes `grade: grainGradeAfterDrying(...)` (`:364`, helper at `src/farmbench/engine/crop-quality.ts:834`) and persists `dryingFeePaidCents` (`:353-365`), read by `logistics.ts:949-958` to avoid double charging.
- Observation: `saleableLots` exposes `moisturePct`, `moistureDiscountCents`, `projectedMoisturePct`, `wetHoldingHours`, `phiViolated` and `enablingTool: 'sell_spot'` (`src/farmbench/engine/observe-views.ts:325-375`). [[lat.md/tool-catalog#Observation and memory]]
- Schema gap: `inspect` is listed as a known key (`src/farmbench/tools/input-schema-fallbacks.ts:323`) but `toolArgSchema` returns `{}` for it (`:725-740`), while the handler requires `input['inspect'] === true` (`src/farmbench/tools/registry/logistics.ts:1034`). [[lat.md/tool-domains#Schema fallbacks]]
- Artifact: `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` `profitCents: -6309` and seed profits −470,673 / +883,993 / +1,511,275, while `README.md:3` quotes other figures. [[lat.md/validity-evidence#Baselines]]
