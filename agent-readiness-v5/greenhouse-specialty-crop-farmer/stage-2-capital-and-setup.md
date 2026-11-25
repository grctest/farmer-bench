# Stage 2 — Capital and setup

## Intent and design references

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.2 requires NAV-bearing protected capital, climate enablement, vent/heat/closed control, Night humidity drift and energy billing. Design references are `lat.md/crop-operations#Specialty post-harvest and protected cultivation`, `lat.md/crops#Greenhouse climate and IPM`, `lat.md/finance#Ledger`, and `lat.md/simulation#Tick ordering`.

## Public route and prerequisites

- `build_protected_structure` is registered in `src/farmbench/tools/registry/crop-animal-expansion.ts:140-169`, `phase: 'M/A/E'`. It validates the kind and delegates to `buildProtectedStructure`.
- `manage_greenhouse action=enable|climate` is registered in `src/farmbench/tools/registry/greenhouse.ts:48-75`, `phase: 'M/A/E'`.
- `enableGreenhouseClimate` requires a real field with `protectedStructure` and rejects a second enable (`src/farmbench/engine/greenhouse-climate.ts:56-84`).
- `setGreenhouseClimate` validates `vent|heat|closed` and a finite 2–40 °C setpoint (`greenhouse-climate.ts:86-106`).
- The dispatcher enforces phase, schema, bankruptcy and tool availability before invoking these handlers (`src/farmbench/runner/dispatcher.ts:881-1179`, `:1384-1407`).

## Capital, state mutation and NAV

**Works — source-verified.**

`buildProtectedStructure` checks cash, posts a balanced `equipment`/`cash` entry, writes `field.protectedStructure`, appends a `structures` record at full cost, and appends `extendedSystems.protectedStructures` (`src/farmbench/engine/protected-cultivation.ts:143-220`). Holding NAV sums structure basis (`src/farmbench/engine/scoring.ts:469-472`); forced liquidation applies the 0.5 structure haircut (`scoring.ts:650-654`).

Current source-derived structure economics:

| Structure | Covered footprint | Capital | Base energy/Night |
|---|---:|---:|---:|
| Greenhouse | 1 ac | $60,000 | $9 |
| High tunnel | 1 ac | $24,000 | $1 |
| Nursery | 0.5 ac | $9,000 | $2 |
| Cold frame | 0.25 ac | $1,500 | $0 |

Source: `PROTECTED_STRUCTURES` and `protectedStructureCostCents`, `protected-cultivation.ts:15-52`, `:106-115`.

This fixes the v3/v4 whole-field capital-price defect. It does **not** enforce the footprint in production; see V5-G06.

## Climate mutation and Night settlement

**Works — source-verified.**

- Enabling creates `{mode:'closed', setpointC:18, humidityPct:70, degreeHours:0, stickyCount:0, beneficialReleases:0}` (`greenhouse-climate.ts:70-83`).
- Night humidity drifts by mode: vent −6, heat/closed +5, clamped 40–98 (`greenhouse-climate.ts:165-168`).
- Mode energy constants are 400/2,400/800 cents for vent/heat/closed (`greenhouse-climate.ts:15-20`).
- Owner-only farms run the Night domain pass through `createLaborSystem` (`src/farmbench/engine/labor-system.ts:593-610`), so the old owner-only skip is fixed.

**Broken — source-verified.**

1. **Double billing.** Canonical order runs `scheduler` before `labor` (`src/farmbench/engine/tick.ts:26-43`). The scheduler calls `runNightAutomations` (`src/farmbench/engine/scheduler/index.ts:1271-1279`), which calls `advanceProtectedNight` for every protected structure (`src/farmbench/engine/automation.ts:358-368`). Later, labor calls `advanceGreenhouseNight` (`labor-system.ts:560`), which charges mode energy again for the same climate-enabled field (`greenhouse-climate.ts:169-174`). A managed greenhouse therefore pays base **plus** mode energy each Night.
2. **Silent free energy.** Both charge helpers return unchanged state when cash is insufficient (`greenhouse-climate.ts:130-132`; `protected-cultivation.ts:232`). No payable, arrears notice or service interruption is recorded.
3. **Temperature control is only a scouting proxy.** `inside` temperature affects `degreeHours` (`greenhouse-climate.ts:159-178`), but crop GDD, heat stress and frost use outside field weather (`src/farmbench/engine/agronomy.ts:814-874`, `:1190-1210`). Heat/vent do not change crop development temperature.
4. **Advertised yield boost is neutralized.** `protectedYieldFactor` is multiplied into `physicalQualityRaw` and then clamped to `[0,1]` (`agronomy.ts:973-1003`; `src/farmbench/engine/phenology.ts:518-536`). A 1.35 greenhouse multiplier cannot raise an otherwise perfect physical channel above 1; it only offsets other stress.
5. **Season extension is dead.** `seasonExtensionDays` appears only in `PROTECTED_STRUCTURES` (`protected-cultivation.ts:23`, `:32`, `:41`, `:50`) and has no production caller.

## Invariants and observations

`assertGreenhouseState` checks mode, setpoint and basic numeric bounds (`src/farmbench/engine/state/invariants-extra.ts:848-874`). It does not verify that the climate field has a protected structure or that scout dates are valid. `greenhouseAlerts` reports humidity and overdue scouting only (`greenhouse-climate.ts:262-300`); there is no low-cash/energy-arrears alert.

## 365-day energy arithmetic

Source-derived, before the double-billing defect:

- Greenhouse base: $9 × 365 = **$3,285**.
- Closed mode: $8 × 365 = **$2,920**; current managed total is **$6,205**.
- Heat mode: $24 × 365 = **$8,760**; current managed total is **$12,045**.
- Vent mode: $4 × 365 = **$1,460**; current managed total is **$4,745**.

These are arithmetic totals, not observed ledger results. Insufficient-cash Nights are silently omitted by current code.

## Exact fixes

- **V5-G07:** make one subsystem own protected energy. Prefer `advanceGreenhouseNight` for managed fields and `advanceProtectedNight` only for unmanaged fields, with one idempotent memo per field/Night. If cash is insufficient, create a payable/arrears record and alert rather than skipping the charge.
- **V5-G05:** apply the yield multiplier to biological yield or a separate uncapped yield channel, not the `[0,1]` physical-quality channel. Keep stress buffering in the clamped channel if desired.
- **V5-G06:** enforce covered acres in structure construction, planting area, transplant scaling, harvest area and observations; do not apply a one-acre structure to a 40-acre stand.
- **V5-G18:** either wire `seasonExtensionDays` into planting/harvest windows and frost logic or remove it from published profiles.
- **V5-G16:** expose structure kind, footprint, base/mode energy and climate history in orientation reads.

## Stage verdict

**Partially functional.** Capital posts and NAV works, climate state mutates on owner-only farms, and humidity/disease effects are real. Double billing, free energy, dead temperature/yield/season-extension effects and unenforced footprint prevent a trustworthy protected-enterprise budget.
