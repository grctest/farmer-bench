# Stage 9 - Failure modes and recovery

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is each adversarial wind-site input rejected specifically and non-destructively, with a recovery path and no cash mint?

## Evidence matrix

| Failure | Code and data | Destructive? | Recovery |
|---|---|---|---|
| Standing crop | `FIELD_HAS_CROP`, `enablingTool: terminate_crop` (`diversified-enterprises.ts:651-657`) | No | Terminate, retry |
| Already converted | `ALREADY_CONVERTED` (`:658-660`, `:704-712`) | No | Another field or retire first |
| 20-site cap | `RECORD_CAP_EXCEEDED` (`:662-664`) | No | No enabling tool named; retire frees slots (EN-WIN-11) |
| Insufficient cash | `INSUFFICIENT_FUNDS` + `borrow_operating_line` (`:668-682`) | No | Borrow or convert fewer acres |
| Duplicate settlement | `ALREADY_SETTLED` (`:870-878`) | No postings | Next crop year (not stated) |
| No sites | `NO_ENERGY_SITES` + `convert_field_to_energy` (`:871-876`) | No | Convert |
| Caller kWh | No kWh key admitted as authoritative; the handler reads no args. A tolerated common key would be ignored silently | No | none |
| Storm damage | Condition falls; generation derates; the floor still pays | Intended external damage | `repair_structure` |
| Grid outage at export | `GRID_DOWN` -> `PRECONDITION_FAILED`, `get_power_status`, meter intact (`power-system.ts:661-671`) | No | Wait |
| Lien | `SALE_REQUIRES_LIEN_RELEASE` + `release_lien` (`diversification.ts:82-95`) | No | Release lien |
| Duplicate export | `ALREADY_SETTLED`/`NO_POWER_EXPORT` (alias `NOTHING_TO_SETTLE`) | No | none |
| Retirement shortfall | `INSUFFICIENT_FUNDS` + `borrow_operating_line` (`:1398-1412`) | No | Borrow, retire |

## Trace

1. Engine refusals return the original state; tool codes are registered domain codes, so none becomes a harness fault.
2. Cash is checked before postings; once keys guard replays.
3. The only state-changing failure is storm damage, which is an external event.

## What holds

- Specific, non-destructive refusals; no cash mint.
- Idempotent duplicate paths.

## Gaps

- No occupancy refusal exists for perennial/pond/easement/pasture fields - conversion succeeds (EN-WIN-01).
- Cap and duplicate-settlement guidance is thin (EN-WIN-11).
- No reading of a missing season defaults to a *higher* multiplier (EN-WIN-12).

## Finding links

EN-WIN-01 (Medium), EN-WIN-11 (Low), EN-WIN-12 (Low).
