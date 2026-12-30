# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Lay-up tool | `lay_up_machine` (`tools/registry/machinery-logistics.ts:1526`), in `machineryToolEntries` | provider-visible; `dry_run` preview; posts one 8,500¢ `repairs`/`cash` debit (`MACHINE_LAY_UP_COST_CENTS`) | source-verified |
| Lay-up marketing / storage gate | `coveredShedForLayUp` + `SHED_SQ_FT_PER_IMPLEMENT = 200` (`infrastructure-assets.ts:156`) | opening `machine_shed` (3,000 sq ft) fits 15 implements; refuses missing/failed/full storage with `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL` | source-verified |
| Persisted protection | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `layUpStructureId` | survives the year boundary; a second lay-up in the same year returns `ALREADY_LAID_UP`; only a valid shed protects | source-verified |
| Cold-start risk | `coldStartFailureRisk` (`engine/machinery.ts:1664`) | 0.25 when freezing and `winterDiesel !== true`; 0 with winter diesel; tractor only (plow has no tank) | source-verified |
| Tankless implement | `coldExposureApplicable` (`get_machinery_status`) = `fuelTankL !== undefined \|\| winterExposureEligible` | the chisel is eligible for cold soak but has no fuel-start refusal (`COLD_START_REFUSED` is tractor-only) | source-verified |
| Exposure loss | `machineColdExposureLossPct` (`:1690`), `applyMachineColdExposure` (`machinery-system.ts:2780-2815`) | severity-scaled loss capped at 8 %/night; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` per machine-year is enforced at `:2792` | source-verified |
| Cold-start recovery | `COLD_START_REFUSED` (`machine-capability.ts:302`) | specific code with `enablingTool: refuel` (winter diesel); the plow's own recovery is lay-up or `unlay_machine` | source-verified |
| Frozen ground | field trafficability (Stage 3) | a frozen field blocks the till order even when the tractor starts | source-verified |
| Acceptance | `equipment-chisel-plow-12ft.test.ts` | lay-up through year boundary; cold-exposure non-fuel seam; unlay path | committed-artifact |

## End-to-end trace

1. **Exposed** — `lay_up_machine`, `unlay_machine` and
   `draw_machine_from_layup` are provider-visible. `get_machinery_status`
   publishes `laidUp`, `layUpYearIndex`, `coldExposureApplicable`,
   `coldStartRiskPct`, `freezing` and `setupHint`.
2. **Reachable** — in autumn the agent calls `lay_up_machine` on the plow with
   the machine-shed id. The opening shed has 3,000 sq ft (enough for the 9
   opening machines at 200 sq ft each). With no shed the call fails with
   `NO_COVERED_STORAGE`; the agent must build/repair storage first.
3. **Executed** — the tool checks `ALREADY_LAID_UP`, storage, cash and busy
   status, posts the 8,500¢ ledger pair, and stamps `laidUp: true` with
   `layUpThroughYearIndex = yearIndex + 1`. The Night pass then skips
   `applyMachineColdExposure` for that machine (`layUpProtectionActive`).
4. **Effective** — an unstored plow left out in a −10 °C night takes
   `machineColdExposureLossPct` up to 8 % condition loss (scaled down by
   exposure count), capped at six charged nights per machine-year. The stored
   plow takes zero. The tractor-side `COLD_START_REFUSED` refuses a freezing
   start on summer diesel at 0.25 risk; the recovery is `refuel` with winter
   diesel. A stored plow resumes in spring through `unlay_machine` /
   `draw_machine_from_layup`.
5. **Observable** — the status tool reports the lay-up and cold-exposure
   applicability; the cold-exposure notice and the `setupHint` tell the agent
   what to do. `SERVICE_DUE` / `COLD_START_REFUSED` name their enabling tools.
6. **Settled** — lay-up posts once; the `layUpThroughYearIndex` stamp persists
   across the 365-day boundary and is consumed by the next spring's protected
   check; invariants reject a lay-up that references a sold shed.
7. **Repeatable** — the next winter re-arms after the through-year stamp
   expires; the six-night cap resets on the year index.

## Notes and gaps

- The prompt's caveat that the six-night cap is "absent" is **stale**: the
  constant is exported at `engine/machinery.ts:1684` and enforced in
  `applyMachineColdExposure` at `engine/machinery-system.ts:2792`. Recorded in
  [verification.md](verification.md).
- Because the plow is tankless, `coldStartFailureRisk` does not apply to it;
  its cold penalty is the 8 %/night exposure path. This matches the code
  comment at `machine-capability.ts:287-295`.
- The lay-up charge is a flat 8,500¢ regardless of machine size; it is not
  plow-specific and is documented as the annual storage prep.
