# Stage 9 - Failure modes and recovery

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

For each adversarial input, is the rejection specific, non-destructive and recoverable without minting cash?

## Evidence matrix

| Failure | Code and data | Destructive? | Recovery path |
|---|---|---|---|
| Field with a standing crop | `FIELD_HAS_CROP`, `enablingTool: terminate_crop` (`diversified-enterprises.ts:651-657`) | No: original state returned | Terminate the crop, retry |
| Field already converted | `ALREADY_CONVERTED` (`:658-660`), also from a replayed once key (`:704-712`) | No | Use another field, or `retire_enterprise` first |
| 20-site cap | `RECORD_CAP_EXCEEDED` (`:662-664`) | No | No enabling tool is named; `retire_enterprise` target `energy` frees slots (EN-SOL-10) |
| Insufficient cash | `INSUFFICIENT_FUNDS` with `requiredCents`, `cashCents`, `maxLineCents`, `minStageAcres: 1`, `enablingTool: borrow_operating_line` (`:668-682`) | No | Borrow, or convert fewer acres |
| Duplicate settlement | `ALREADY_SETTLED` (`:870-878`) | No postings | Wait for the next crop year; the code does not say so (EN-SOL-10) |
| No sites to settle | `NO_ENERGY_SITES`, `enablingTool: convert_field_to_energy` (`:871-876`) | No | Convert a field |
| Caller-supplied kWh | The provider schema admits no kWh key; the handler reads no args at all. A tolerated common key would be silently ignored (EN-SOL-08 class) | No | none needed |
| Storm damage | Structure condition falls (`applyStructureWeatherDamage`); generation derates; the floor still pays | State change is the intended damage | `repair_structure` restores condition |
| Grid outage at export | `GRID_DOWN` -> `PRECONDITION_FAILED`, `enablingTool: get_power_status`, meter and cash intact (`power-system.ts:661-671`) | No | Wait out the outage or settle next year |
| Lien on the meter/site | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: release_lien` (`diversification.ts:82-95`) | No | Release the lien |
| Duplicate export settlement | `ALREADY_SETTLED` (forged meter) or `NO_POWER_EXPORT` (empty meter); alias returns `NOTHING_TO_SETTLE` | No | none needed |
| Retirement short of cash | `INSUFFICIENT_FUNDS`, `enablingTool: borrow_operating_line` (`:1398-1412`) | No | Borrow, then retire |

## Trace

1. Every engine refusal returns the caller's original state object; the tool layer maps engine codes to registered tool codes (`tool-codes.ts`) so none becomes a harness error.
2. The only state-changing failure is storm damage, which is an external event, not a tool misuse.
3. Cash is checked before postings on every money path; the once keys guard replays.
4. Recovery is either a named enabling tool or a later phase/year.

## What holds

- All rejections are specific and non-destructive; no path mints cash on refusal.
- Engine guard codes (`NO_ENERGY_SITES`, `GRID_DOWN`, `NO_POWER_EXPORT`) are registered domain codes.
- The duplicate-settlement and duplicate-export paths are idempotent.

## Gaps

- The 20-site cap names no enabling tool.
- `ALREADY_SETTLED` does not tell the agent the next settlement is next crop year.
- Occupancy refusals for perennial/pond/easement/pasture fields do not exist at all - the "failure mode" is that the conversion succeeds (EN-SOL-01).

## Finding links

EN-SOL-01 (Medium), EN-SOL-10 (Low).
