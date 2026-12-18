# Agent-readiness v6 audit — the cut-flower farmer (annual repeat-cut bunch enterprise)

**Scenario:** `prompts/scenario-prompts/92-flower-farmer.md`
**Audited:** 2026-12-18. **Mode:** source-only re-audit — no `bun test`, no check chain, no live provider, and **no fixed-seed dispatcher probe** (runtime behavior was **not re-probed**; no operator authorization was given for a probe).
**Evidence classes used:** `source-verified` (current source read in this audit), `committed-artifact` (committed catalog JSON, committed docs, committed reference artifacts), `historical` (prior-audit IDs retained only as leads). **No `runtime-probed` claim appears anywhere in this report.** Every status below was re-derived from current source; committed artifacts are dated evidence only.

> Prior audit IDs (AUD-01, AUD-02 heat half, FF-03, FF-04, AUD-03, HI-04) were treated as historical leads. All are confirmed resolved on current source and are **not** re-reported as open. The one historically still-open item, **FF-05**, is confirmed at its current owner. Two additional source-verified gaps (FF-06, FF-07) are newly derived in this pass. See `findings-and-fixes.md#Resolved-since-prior-audit`.

## Overall verdict: Partially functional

The annual repeat-cut flower enterprise is implemented end-to-end on current source: closed crop identity and bunch units, catalog cut windows and per-cut GDD, a persisted cut counter with year-boundary rollover, state-derived florist grading with Night vase-life decay, a flower cooler capacity/cooling gate, hand-cut labour/PPE settlement, a dedicated `florist_direct` / `flower_cull` sale path with caller-price rejection and buyer standing, a dedicated flower budget observation, and invariants over cut ledgers, graded lots and settlements. Technical support for the loop is therefore mostly live — but it is **not fully functional under the public tool surface**, and economic viability is **not established**.

Three source-verified gaps remain:

- **FF-06 (High)** — the exported provider-facing schemas of `sell_direct`, `settle_florist_demand` and `get_flower_enterprise_budget` omit the `crop`/`quantity`/`lotId` (respectively `cropId`) arguments their handlers read. A schema-conforming agent cannot express which flower crop to sell or how many bunches; only the broader dispatcher `validationInputSchema` accepts those keys.
- **FF-07 (High)** — the advertised 18% `florist_direct` premium and 15% flower-grading premium are not cash-realizable on raw/gr-graded bunch lots: `settledLotPriceCents` caps payable at `min(booked lot value, grade-adjusted quote)`, and the booked flower lot value is derived from base price × factors ≤ 1, so it never reaches the premium quote.
- **FF-05 (Medium, still open from prior audit)** — there is no separate flower NAV line; flower value rides the shared `inventory` and `growingCrops` buckets, and the scoring bridge, `DetailedNavBreakdown`, and invariant seams have no flower-specific field.

### Technical support: Partially functional

| Stage | Verdict |
| --- | --- |
| 1. Orientation | Partially functional |
| 2. Establishment | Fully functional |
| 3. Bloom and tending | Fully functional |
| 4. First cut | Fully functional |
| 5. Repeat cuts | Fully functional |
| 6. Bunch grading and cooling | Partially functional |
| 7. Florist sale | Partially functional |
| 8. Profit and repeatability | Partially functional |

The "fully functional" stage verdicts are **only** about the engine loop being wired from source; they are not runtime success claims.

### Economic result: Not established

- No fixed-seed 365-day run was executed (source-only audit). No committed artifact establishes this persona's profitability.
- The generic committed baseline (`docs/reference/scripted-year-baseline.json`, dated artifact) covers the reference farm only (`profitable: false` on seeds 1/2/3, `harvestedCropLots: 0`) and exercises no flower enterprise.
- Unit arithmetic is source-derived but not a season margin: `cut_flowers` catalog ceiling is 12,000 bunch/ac at 650c/bunch, four cuts; `sunflower_flowers` 5,400 bunch/ac at 900c/bunch, three cuts; all flower catalog provenance is `estimate`/`low`. Per-cut hand labour, cut gloves, a 400,000c flower cooler plus its nightly operating memo, packing, cull disposal and 15%/18% premium arithmetic are all live cost/revenue seams, but FF-07 shows the headline premiums do not reach cash on the raw bunch lot. Only an authorized fixed-seed run can settle the margin.

## Persona configuration recorded for this audit

| Setting | Value |
| --- | --- |
| Seed | `1` (fixed, recorded as the probe seed; **not executed**) |
| Ruleset | `realism_v1` (the only ruleset `resolveRunConfig` resolves) |
| Opening scenario | canonical `standard` (`CANONICAL_OPENING_ID`), home `home_place_40`, field `F-001`, 40 acres, 10,000,000c cash, 5,000,000c operating line |
| Horizon | 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`), one crop year |
| Calendar | fixed March→February; cut windows fall on run days 93–112 (Jun), 123–142 (Jul), 154–173 (Aug), 185–204 (Sep) |
| Runtime status | **not re-probed** — no `runtime-probed` claims appear in this report |
| Active domains | default `standard` domains; no `manage_flower`/cut-flower tool exists or is required (all work flows through generic crop/postharvest/market tools plus dedicated flower-settlement tools) |

## Document index

| Document | Stage | Stage verdict |
| --- | --- | --- |
| `01-orientation.md` | Discovery: crop id, bunch unit, cooler, florist channel, next enabling tool | Partially functional |
| `02-establishment.md` | Seed/plugs, transplant compatibility, planting work order, stand creation | Fully functional |
| `03-bloom-and-tending.md` | GDD/flowering stage, heat rule, label/REI, weather, quality into grade | Fully functional |
| `04-first-cut.md` | First harvest into bunch inventory, provenance lot, stand left open | Fully functional |
| `05-repeat-cuts.md` | Second/third cuts, regrowth, per-cut labour, unique lots, year rollover | Fully functional |
| `06-bunch-grading-and-cooling.md` | Grading line, stem→bunch, shelf life, cooler capacity/energy, spoilage | Partially functional |
| `07-florist-sale.md` | `florist_direct`/`flower_cull`, standing, capacity, caller-price rejection, cash | Partially functional |
| `08-profit-and-repeatability.md` | Cost/revenue reconciliation, second cycle, year boundary, NAV | Partially functional |
| `findings-and-fixes.md` | Ranked findings, exact file/symbol fixes, regression scenarios, resolved-since-prior-audit | 3 findings (2 High, 1 Medium) |
| `verification.md` | Sources read, symbols re-derived, constraints, falsifiers | — |

## Top findings

| Id | Severity | Summary |
| --- | --- | --- |
| FF-06 | High | Provider schemas for `sell_direct`, `settle_florist_demand`, `get_flower_enterprise_budget` drop the crop/quantity/lotId args their handlers read; a schema-conforming agent cannot drive the florist sale. |
| FF-07 | High | The 18% florist and 15% grading premiums are not cash-realizable on bunch lots: `settledLotPriceCents` caps payable at booked lot value, which is base price × factors ≤ 1. |
| FF-05 | Medium | No separate flower NAV line (still open from prior audit); flower value rides `inventory` and `growingCrops`. |

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`; treated `flowers.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `tool-domains.md` as the implementation map and verified their symbols against source.
2. Re-derived the flower loop from current source starting at `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool`, then each handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Searched for live callers of every named flower helper; a helper, constant or state field with no live caller would have been reported as absent, not as evidence.
4. Recorded exact file/symbol evidence and an evidence class for every material claim; recorded the seed, ruleset, opening scenario and horizon in every evidence matrix.
5. Did not run `bun test`, the check chain, a fixed-seed dispatcher probe, or a live provider; did not modify source, tests, catalogs, configuration or `lat.md`.
