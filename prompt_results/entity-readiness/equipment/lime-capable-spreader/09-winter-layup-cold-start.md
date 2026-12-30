# Stage 9 — Winter lay-up and cold start

**Status: Fully functional (source-verified).** Lay-up is a priced, persisted
transition exposed as a real provider-visible tool with explicit refusal codes;
cold exposure/start risk are live engine authorities; unlay is a non-destructive
reverse.

## Lay-up

- `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts##lay_up_machine`,
  order 72.8, phase `M/A/E`) has a closed schema (`machineId`, `machine_id`,
  `structureId`, `structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`).
- Gates, all non-destructive: `UNKNOWN_MACHINE`, `ALREADY_LAID_UP` (same year),
  `NO_COVERED_STORAGE` (no `machine_shed`), `SHED_FAILED` (condition),
  `SHED_FULL` (no free sq_ft), `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`
  (enabling tool `borrow_operating_line`), `MACHINE_BUSY`, plus a `dry_run`
  preview returning `PREVIEW_ONLY` with the 8,500¢ cost.
- `MACHINE_LAY_UP_COST_CENTS = 8_500` (`src/farmbench/engine/machinery-system.ts`)
  posted once as `repairs`/`cash`; the machine gets `laidUp: true`,
  `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`,
  `layUpDay`; a sprayer also gets `sprayerLayUp` and boom drain. `layUpRequested`
  is cleared so Night does not double-charge.
- The Night pass `applyMachineLayUp` runs in the freezing season automatically
  and also honours an explicit request; with no shed it emits one
  `NO_COVERED_SHED` notice and lays up nothing. The machinery bind and capability
  gates refuse a laid-up machine with `MACHINE_LAID_UP` and
  `enablingTool: 'unlay_machine'`.
- `unlay_machine` (order 72.85) is the reverse at the same 8,500¢ storage-prep
  price; it clears the stamps for that machine only and refuses a machine that is
  not laid up without charging.
- `draw_machine_from_layup` also exists for the spring draw path.

## Cold exposure and cold start

- `COLD_START_UPSET_PCT = 0.25` and `COLD_WEAR_MULTIPLIER = 4`
  (`src/farmbench/engine/machinery.ts`).
- `coldStartFailureRisk(winterDiesel, freezing)`: `0` if not freezing, else
  `0` with winter diesel and **0.25** with summer diesel.
- `machineColdExposureLossPct(temperatureC, coldStartRisk)`:
  severity `clamp((2 − T)/10, 0, 1)`, loss
  `min(8, severity × (4 + coldStartRisk × 16))` — capped at **8% per night**,
  decaying as the night warms (each additional exposure night is charged by the
  same curve; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` caps swept nights).
  A laid-up machine is protected; `MACHINE_COLD_EXPOSURE` notice names
  `lay_up_machine`.
- `machineBreakdownProbability` adds `coldRisk` on top of the base hazard and
  caps at 0.6, so cold starts raise the live breakdown probability rather than
  merely displaying a number.
- `applyMachineColdExposure` runs on the Night pass with the day's mean
  temperature from the run weather; `coldStartRiskPct` is persisted and cleared
  when the freeze ends, feeding the cold-start alert.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`; closed schemas; `dry_run` preview | source-verified |
| Reachable | phase `M/A/E`; coverage and cash gates; `structureId` supports a chosen shed | source-verified |
| Executed | tool posts ledger and stamps; Night `applyMachineLayUp` also runs | source-verified |
| Effective | storage protects cold exposure; cold-start risk feeds breakdown cap; stored stamps persist | source-verified |
| Observable | explicit codes (`NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`MACHINE_BUSY`/`ALREADY_LAID_UP`) with enabling tools; `MACHINE_COLD_EXPOSURE`/`MACHINE_LAID_UP` notices | source-verified |
| Settled | one 8,500¢ post; `MACHINE_LAY_UP_NOTICE` | source-verified |
| Repeatable | deterministic; unlay is a real reverse | source-verified |

## Trace

- `lay_up_machine` → `coveredShedForLayUp` → gates → `postLedgerEntry` →
  state stamp → notice.
- Night: `applyMachineLayUp` → `applyMachineColdExposure` →
  `machineColdExposureLossPct` → `withRecomputedResale` → `MACHINE_COLD_EXPOSURE`.
- Next-season: `layUpProtectionActive` (through-year stamp) protects spring;
  `MACHINE_LAID_UP` blocks dispatch until `unlay_machine`.
