# Consequence audit — combines and headers

Fresh source-first audit of `combine_class7`, `combine_class9`,
`grain_header_20ft` and `corn_header_8row`, following header/combine setup
through field loss, grain quality, downtime, storage, refusal, ledger and NAV.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (seeds `2`/`3` declared, **not executed** — source-only) |
| Ruleset | `standard` audit label; source forces `realism_v1` |
| Opening scenario | [[src/farmbench/engine/scenario.ts#buildStartingState]]: `combine_class7` (condition 60, 4,100 h), both headers (condition 60) in the opening fleet |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for stored-lot/year memory |
| Runtime | **not re-probed**: no dispatcher probe authorized; no tests/lint/typecheck/`lat check`/providers |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed** (none),
**historical** (prior reports only).

## Overall verdict

**Partially functional.**

- **Technical support:** harvest settlement is rich and mostly wired: header
  compatibility and mismatch pricing, rotor/cracked-grain loss, moisture and
  grade, sprout/DON risk, disease timing, stone damage, rock-ingestion damage
  and downtime, wet-holding clocks, lot minting, and once-per-lot combine-loss
  stamping. Four seams are not reachable or are inconsistent: the opening
  combine has no grain-tank stamp; the tank counter caps below the minted lot;
  the rock trap cannot be engaged; the grain-path cleanout gate has no writer.
- **Economic result:** harvest losses and dockage reach lot value and sale. The
  shared service full-heal and the absent tank constraint are the main economic
  leaks.

## Caveats

- `combine_class9` is T2 and not owned at open; its acquisition path is traced
  but not exercised at baseline.
- Prior run replaced; prior findings re-adjudicated in `findings-and-fixes.md`.
