# Feed-hazard auditor farmer - agent-readiness audit

Persona: a feed-safety screener whose whole edge is refusal - it screens every ration and stored lot, quarantines suspect feed and reformulates around the risk instead of optimising gain, breeding or marketing.

- Ruleset: `realism_v1` (single mode, 1 m grid, individual livestock detail).
- Horizon: 365 days / 1,460 ticks / four phases per day.
- Opening scenario: canonical `standard` opening (layer herd `H-001`, 10,000,000 cents starting cash, 40-acre starting lease) unless a scenario says otherwise.
- Seed: no seed was fixed for this audit because no runtime probe was run. Every claim below is **source-verified** (or explicitly marked otherwise); runtime behaviour is **not re-probed**.
- Evidence classes used: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No probe or live provider was run, so no claim here is `runtime-probed`.

## Verdict

- Overall: **Partially functional**.
- Technical support: the refusal and downgrade core exists end-to-end in source (feed gate, Night active-lot downgrade, storage shrink, sale grade), but the provider schema cannot express several advertised feed controls, the hazard-lot notice is suppressed for the very conditions the Night downgrade reacts to, and the TMR mixer launders hazard labels. See `findings-and-fixes.md`.
- Economic viability: **not established**. Source-only arithmetic shows hazard costs and mitigation prices are wired to cash, but no fixed-seed 365-day run was authorised, so persona profitability is neither demonstrated nor refuted.

## Document index

| Document | Section-3 stage | Focus |
| --- | --- | --- |
| `01-orientation.md` | 1 Orientation | feed lot, ration, reserve quality, moisture, wet-holding, mycotoxin, spoilage visibility |
| `02-triggering.md` | 2 Triggering | `manage_livestock action=feed` schema and hazard outcomes |
| `03-health-cuts.md` | 3 Health cuts | feed-time penalty, Night downgrade, dairy dumps, notices |
| `04-condition-and-mortality.md` | 4 Condition and mortality | condition drift, daily mortality, persistence, observability |
| `05-quarantine-and-replacement.md` | 5 Quarantine and replacement | hold/release/dispose/replace, safe-lot feed, `mix_tmr`, storage dry/aerate |
| `06-mycotoxin-path.md` | 6 Mycotoxin path | wet holding, heating, spoilage, sample grade, feed and sale use |
| `07-profit-and-repeatability.md` | 7 Profit and repeatability | second cycle, cost/NAV settlement, technical vs economic split |
| `findings-and-fixes.md` | all | ranked findings with fixes and regression scenarios |
| `verification.md` | all | method, docs read, evidence classes, limits |

## Re-audit guard

- F1 (High) - resolved: `FEED_HAZARD_REFUSED` with `hazard`/`assay`/enabling tool and unchanged state. Confirmed at `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (feed gate, lines ~720-742).
- F2 (High) - resolved: `moldRisk` is `max(feedSafetyAssay(lot), caller)` so a clean lot cannot be relabelled to escape the penalty. Confirmed in the same handler (lines ~697-716).
- F3 (Medium) - resolved: `feedSafetyAction` is in the generated provider key table (`src/farmbench/tools/input-schema-fallbacks.json`, `manage_livestock`) and the tool description names `manage_feed_safety` (`src/farmbench/tools/livestock/livestock.ts:97`). A related Low drift remains as FH-7.
- F4 (Medium) - still open: `FEED_HAZARD_LOT` has no alert projection. Confirmed: `src/farmbench/engine/observe.ts#buildObservation` (feed-hazard view at line ~511) exposes only quarantined lot ids, and no `FEED_HAZARD` handler exists in `src/farmbench/engine/observe-alerts.ts`.
