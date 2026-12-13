# Consequence audit - winter wheat

Fresh source-only audit of `winter_wheat` (GDD base 0 / upper 25 / 1650 C-days with
`vernalization_included: true`; plant Aug 25-Oct 5, optimum Sep 1-20; harvest
Jul 5-20 with `year_offset: 1`; 80 bu/ac, 600 c/bu; 1.35M seeds/ac at 0.85
stand; N reference 90 lb/ac; flags `stubble_crop`, `storage_sensitive`,
`straw_yielding`; water peak heading). It is the only vernalized crop, so the
audit centres on the 600-hour chill requirement, the Day-365 boundary, the
year-offset harvest and the grain-plus-straw settlement. The prompt's nominal
path is `prompt_results/consequences/crops/winter-wheat/`; this rerun was
assigned `prompt_results/consequences/crops/04-winter-wheat/`, used here. The
older run under `crops/winter-wheat` was historical only.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified; no runtime draws made) |
| Ruleset | `standard` (no zones/grid) |
| Opening scenario | standard diversified farm with opening fields |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 730 days for every harvest/year-boundary claim; 365 only to show what the default horizon can reach |
| Runtime | **not re-probed** - no dispatcher probe, test, lint, typecheck, `lat check` or provider was run |

## Evidence classes

- **source-verified** - read in current source (`file#symbol`).
- **committed-artifact** - catalog JSON and `lat.md/`.
- **runtime-probed** - none in this audit.
- **historical** - prior audits/prompt text only.

## Overall harvest-horizon arithmetic (source-derived)

Planting is accepted on any day inside Aug 25-Oct 5. Harvest is a dated window
Jul 5-20 of the following crop year (`winter_wheat.json` `year_offset: 1`),
i.e. run-day ordinals 365+127..365+142 in the year-2 portion of a 730-day run.
The runner's default horizon is 365 days (`runner/lifecycle-drivers.ts` :800),
and `run-config.ts#HARVEST_HORIZON_REQUIREMENTS.winter_wheat` is 730. A 365-day
run therefore pays the autumn establishment costs and can never reach the
harvest window. This is disclosed, not silent: the plant result carries
`requiredHorizonDays`, `horizonDays` and `requiresMultiYear`
(`registry-work-order-planting.ts` :1666-1701), field status carries a
`HARVEST_OUTSIDE_HORIZON` notice with `enablingTool: 'season --days 730'`
(`tools/registry/observability.ts` :1088-1098), and the harvest booking
refuses with `OUTSIDE_HARVEST_WINDOW` (`registry-work-order-harvest.ts`
:324-360). It is still ranked High below because nothing refuses the planting.

## Overall verdict

**Partially functional.** Technical support: vernalization accumulation,
stage hold, Day-365 stand persistence, year-offset harvest gating, Fusarium
timing, sprout damage, grain and straw lots, storage-sensitive Night spoilage,
grade/refusal and settlement are implemented with live callers. The crop is
correctly multi-year and produces no phantom grain or straw from a failed
stand.

Gaps: the whole-field harvest path never stamps `donRiskPct` on a winter wheat
lot (only barley), although the zoned path does; an unharvested or terminated
winter wheat year leaves no carryover marker or history row; the zoned harvest
path omits the generic shatter/lodging loss used by the whole-field path; the
default 365-day run accepts the planting even though the harvest needs 730
days; and the catalog leaves elevator shrink null so wet wheat pays a drying
fee without scale shrink. Economic result: the two-year accounting is
coherent, but DON risk and a missed harvest can under-price the lot and the
sunk autumn cost respectively.

Severity counts: Critical 0 - High 2 - Medium 2 - Low 1.

## Files

`gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Catalog calendar, GDD, seeding and economics provenance are `confidence:
  low`; magnitudes are estimates.
- No runtime probe: vernalization trajectories, winterkill and the Day-365 diff
  are source-derived only. Every dispatcher-success claim is not re-probed.
- `oats`/`barley` and `corn` are comparison/rotation partners only; their own
  audits are separate prompts.
- `realism_v1` winter-survival seams were read in source but not executed.
- Standard ruleset has no zones/grid, so the whole-field harvest path is the
  audited default; zoned observations are noted where the realism path differs.
