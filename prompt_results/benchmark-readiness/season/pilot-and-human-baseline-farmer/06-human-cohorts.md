# 6. Human cohorts

## Contract
`HUMAN_COHORTS` and `CURRICULUM_SCENARIOS` are complete and reachable (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `HUMAN_COHORTS = ['novice','experienced','expert']`.
- Code: `CURRICULUM_SCENARIOS` has 4 entries with objective predicates: `read-the-farm`, `plant-a-field`, `price-a-contract`, `harvest-a-field`.
- Probe: `cohorts: ["novice","experienced","expert"]`; `scenarios: ["read-the-farm","plant-a-field","price-a-contract","harvest-a-field"]`.
- Reachable via `human-baseline scenarios` CLI and `get_human_baselines` catalog cohorts.

## What works
- Cohorts and scenarios are complete, exported through the season ops facet, and reachable from the CLI/tool.

## Gaps
- None.

## Fix
- None.

