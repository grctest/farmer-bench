# Consequence audit — barley (`barley`, spring)

Scope: `barley` stand (plant Mar 20–Apr 25, opt Mar 25–Apr 10; 1,100 GDD at 4/28 °C; `stubble_crop`, `storage_sensitive`, `straw_yielding`), a preceding cereal stand (Fusarium), malting/feed buyers (`coop_contract`, `spot_elevator`, `feed_mill`) and the bin/dryer.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for rotation/Fusarium and year-boundary |
| Realism variant | `realism_v1` for zone/weather seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: protein is computed from nitrogen (`barleyProteinPctFromNitrogen`), malting grade reads the 9–12.5% acceptance band (`maltingBarleyQuality`), DON and germination decay are persisted, wet holding and storage run at Night, and the sale path consumes the same truth. The unharvested carry-over marker is absent for barley.
- Economic result: 95 bu/ac at 450¢/bu (feed bid reference) with a malting premium above feed; contract-discounted settlement (0.8 fallback without a buyer). No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Protein/DON scenarios are source-derived, not executed.
