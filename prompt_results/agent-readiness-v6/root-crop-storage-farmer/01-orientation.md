# Stage 1 — Orientation

**Header:** seed `--seed 1` (recorded, no probe run) · ruleset `standard` · opening scenario default 365-day farm · horizon 365 days / 1,460 ticks · **runtime not re-probed**. Evidence class: **source-verified** unless marked committed-artifact.

## End-to-end trace

| Link | Current source evidence | Evidence class |
|---|---|---|
| Public tool / exact schema | `get_field_status` — `tools/registry/observability.ts:495-509` (order 1.5, `observe`, phase `*`, paginated, `field_ids[]`, `include_zones`, cursor 25). `get_soil_status` — `observability.ts:2295-2309` (alias of `get_soil_report`). `get_crop_guide` — `observability.ts:1674-1679`. `get_weather_forecast` — `tools/registry/observe.ts:500-505` (numeric `days` 1-7, ≤7-day point bands, premium subscription for 80% bands). `get_profit_levers` — `tools/registry/profit-levers.ts:21-27` (`finance`, `*`, read-only, optional `focus`). | source-verified |
| Registration / availability | All five are single `TOOL_REGISTRY` entries, no `placeholder:true`/`agentSafe:false` → provider-visible (`registry.ts#isAgentAdmitted:962-964`, `#providerVisibleTools:968-970`); phase `*` → admitted every phase (`TOOLS_BY_PHASE:983-999`). | source-verified |
| Handler / engine read | Pure reads; `get_crop_guide` publishes stage/GDD and planting/harvest windows (`observability.ts:1826-1832`), root price units via `basePriceCentsPerUnit`/`rootContractTerms.basePriceUnit` (`:1797-1799, 1846-1853`) and the storage-prerequisite note (`:1853`). `get_field_status` publishes water budget, 7-day predicted harvest moisture, `weedRisk` projection, `rotationPathogenPressure` (`:687-695`). `get_profit_levers` publishes validated levers with tool names and advisory bands only (`:63-75`). | source-verified |
| Scheduler / Night caller | None — read tools. | source-verified |
| Persisted state & invariants | Reads `FarmState`/catalog only; no mutation. | source-verified |
| Observation / alert | These **are** the observation surface; `observe.ts#buildObservation` mirrors the same authorities. | source-verified |
| Ledger / NAV | None. | source-verified |

**Catalog facts (committed-artifact):** `catalog/data/crops/potato.json` — planting window Mar 25–May 5 (optimal Apr 5–25), harvest Aug 15–Oct 15, GDD base 7.2/target 1,350, yield ceiling 550 cwt/ac, base price 1,200¢/cwt, flags `root_crop`. `sugar_beet.json` — planting Mar 25–Apr 30 (optimal Apr 1–20), harvest Sep 20–Nov 15, GDD base 4.4/target 1,550, yield ceiling 35 t/ac, base price 4,800¢/t, flag `root_crop`.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | PASS | Five single, provider-visible, phase-`*` read tools. |
| Reachable | PASS | No prerequisites. |
| Executed | PASS | Pure projections over persisted/catalog truth. |
| Effective | PASS | Windows, root price units (`cwt`/`t`), rotation pathogen pressure and storage prerequisites are disclosed. |
| Observable | PASS | Primary grounding surface. |
| Settled | PASS (n/a) | No settlement. |

**Partial disclosure:** `get_crop_guide` does not state the 3-year `ROTATION_INTERVAL_YEARS` for potato/sugar beet (`crop-quality.ts:1680-1682`); it discloses only a dry-bean/Sclerotinia note (`observability.ts:1857-1860`). Recorded under F24-20.

## Related findings

F24-20 (rotation-interval disclosure), F24-13 (storage-status read gaps).
