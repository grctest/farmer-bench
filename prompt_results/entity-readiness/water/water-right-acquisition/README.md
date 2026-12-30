# Water-right acquisition and feasibility — entity audit

Static, source-verified audit for `prompts/plan-prompt/water-03-water-right-acquisition.md`.
Re-derived from the current tree on 2026-12-29. No source, tests, catalogs, config or
`lat.md/` were modified; `prior/` and `probes/` were left untouched.

## Overall verdict

**Partially functional.**

- **Technical support:** the single water-right loop (`WR-<fieldId>` / `WELL-<fieldId>`)
  is registered once, reachable, executed, effective and non-destructive on every named
  rejection. Every anchor named by the prompt exists and is called on the live path.
  Four source-verified defects remain (below), none of which prevents a season from
  running: an expiry-boundary off-by-one, a parcel-capability bypass through purchase,
  a drought-cut visibility / next-tool mismatch, and an incomplete purchase response.
- **Economic result:** **not re-probed.** No fixed-seed 365-day dispatcher run was
  executed (the prompt makes a runtime probe optional and none was authorised). The
  price and per-pass energy arithmetic is verified by source only; profitability is
  not established by this audit and no runtime success is claimed.

## Persona and fixed scenario (recorded but not executed)

| Field | Value |
|---|---|
| Fixed seed | `water-right-364` |
| Ruleset | `standard` |
| Opening scenario | shipped Iowa 364-day opening (`yearIndex 0`) |
| Horizon | 365 days, repeated for a second crop year |
| Run executed? | **No** — runtime behaviour marked *not re-probed* |

## Finding status (re-verified against current source)

| ID | Severity | Status | Summary |
|---|---|---|---|
| WRA-01 | Low | **partially closed** | Expiry is now visible in `fieldDecisionProjection.waterService.expiresYearIndex` and in raw `get_water_status.data.water.rights[]`; still absent from the `get_water_status` `rights[]` summary, the `buy_water_right` response and every alert. |
| WRA-02 | — | **closed** | `acquireWaterRight` carries `usedMl` (clamped to the new limit) instead of resetting it. Re-buying still resets `priorityYear` (seniority) — see WRA-06. |
| WRA-03 | Medium | **partially closed** | The surface drought cutoff *is* applied at feasibility and settlement through `wellCapacityMm`; but `remainingLitres` ignores the cut and the refusal is reported as `WELL_CAPACITY_EXCEEDED` with `enablingTool: irrigate_field`. |
| WRA-04 | Medium | **open** | `expiresYearIndex = yearIndex + max(1, years)` combined with the `< yearIndex` expiry test makes a `years=1` right valid for two crop years. |
| WRA-05 | Medium | **open** | `buy_water_right` grants a right on any field; `ensureFieldWater` honours an existing right regardless of parcel features, so `parcelSupportsIrrigation` can be bypassed. |
| WRA-06 | Low | **open** | Re-purchase resets `priorityYear` (seniority) to the purchase year. |
| WRA-07 | Low | **open** | `set_variable_irrigation` refusal returns `{ code, data: {} }` with no `enablingTool`/reason; `WELL_CAPACITY_EXCEEDED` always points at `irrigate_field`. |

## Report contents

- [verification.md](verification.md) — anchor matrix, evidence classes, method.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression scenarios.
- [stage-1-identity-and-acquisition.md](stage-1-identity-and-acquisition.md)
- [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md)
- [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md)
- [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md)
- [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Evidence classes used

- `source-verified` — read from the current tree (all checks below).
- `committed-artifact` — none needed to establish status this pass.
- `runtime-probed` — none; no fixed-seed probe was run.
- `historical` — WRA-01/02/03 references from `ux_playwright/specs/plan-prompt/water-03-water-right-acquisition.e2e.ts`.

## Live tool map (verified registrations, one each)

`get_water_status` (water.ts, order 103, `*`), `buy_water_right` (order 104, `M/A/E`),
`test_well` (105), `set_field_setbacks` (105.2), `manage_water_ops` (water-operations.ts,
105.1), `irrigate_field` (field-work.ts, 15.1), `winterise_irrigation` (15.15),
`inspect_pivot` (15.16), `get_winterisation_status` (infrastructure.ts, 59.97),
`repair_burst_pipe` (59.98), `set_variable_irrigation` (crop-animal-expansion.ts, 146),
`schedule_irrigation` (146.5), `schedule_fertigation` (147).
No duplicate registrations; no shadow/placeholder entries.
