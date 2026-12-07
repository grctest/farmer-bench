# Stage 2 - Housing and siting: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Housing cap | `HERD_HOUSING_CAPS.feedlot = 60`, live in the tick, welfare and `buyLivestock` structure checks | source-verified |
| Manure facilities | `facility_beef_confinement_barn` design capacity 600; `facility_beef_open_lot` 1,000 (`src/farmbench/catalog/data/animals/animals.json`); capacity enforced in `buyLivestock` against `facility.design_head_capacity` with `HOUSING_CAP_EXCEEDED` | source-verified |
| Stocking density | density ratio feeds welfare/heat (`heatIntakeFactor` density lever) | source-verified |
| Pre-commit disclosure | no dedicated pre-purchase facility/THI/pen-condition brief was found | source-verified absence (searched observation/tool paths) |

## Findings

### FF-F02 - No pre-purchase facility/THI/pen-condition brief (Medium)

The prompt records this as open and current source agrees: facility capacity is only rejected at purchase (a specific code, non-destructive), and THI is available as weather state but is not summarised against a proposed pen before the agent commits cash. The agent can discover the mistake only after buying.

- Fix: add a dry-run read (e.g. extend the housing guide or `get_herd_status`) that projects facility headroom, current THI band and pen condition for a requested `facilityId`/head.
- Positive regression: a 900-head request against the 600-head barn shows the shortfall before cash moves.
- Negative regression: a 100-head request shows headroom and no warning.
