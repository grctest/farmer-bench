# Findings and fixes — The custom-hire farmer

## Evidence standard

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.


## Active findings (severity-ranked)

### F-01 — Lateness and completion are still caller-asserted in record_ancillary_income (High)

**Label: source-verified.** `src/farmbench/tools/registry/finance.ts:2179-2183` reads `daysLate`/`completed` from input and applies the standing hit at `:2357-2365`; the newly added work-evidence gate (`:146-174`, `:2090-2103`) proves a harvest happened but does not derive its timeliness. `src/farmbench/engine/custom-job-market.ts:418` derives liability from state instead.

**Fix:** Derive `daysLate`/`completed` from the completed harvest work order deadline and persisted miss markers, and echo caller values as ignored.

### F-02 — Job costs are unbounded caller inputs (Medium)

**Label: runtime-probed + source-verified.** Seed-1 wage-only call with four 9,000c cost overrides posted -36,000c cash with `costCents:36000` and no `ignoredArgs`. `src/farmbench/tools/registry/finance.ts:2162-2178` accepts `fuelCents`, `laborCents`, `wearCents`, `travelCents` with only a non-negative clamp; margin at `:2211-2219` uses them directly.

**Fix:** Source costs from catalog rates × units/hours or bound them to published bands; report any caller override as ignored.

### F-03 — Committed 365-day lane never exercises a custom-work offer (Medium)

**Label: runtime-probed + committed-artifact + source-verified.** Seed-1 `custom_hire` scenario toolCodes = only `record_ancillary_income`, cash 6,000; committed lens 57 `deltaCents:5000`, `seed:"3"`, `metric:"cash"`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1408-1423` is wage-only.

**Fix:** Add a lane that posts an offer, completes a machine-bound harvest work order, then records income, comparing on-time vs late cash and standing.

### F-04 — `capCents` observation reports booked income, not the cap (Low)

**Label: runtime-probed + source-verified.** After posting an offer, `get_observation.sales.customHire.capCents` is `null`; `src/farmbench/engine/observe-views.ts:1117` reads `ancillary.incomeCents` while the real caps live at `src/farmbench/engine/ancillary-income.ts:22-27`.

**Fix:** Publish `seasonIncomeCents` and `phaseCapCents`/`seasonCapCents` as separate fields.

### F-05 — Caller rate/units are ignored without an ignoredArgs echo (Low)

**Label: runtime-probed + source-verified.** A `record_ancillary_income` call with `rateCents:999999, units:999` alongside a valid offer produced no `ignoredArgs`, although `src/farmbench/tools/registry/finance.ts:2000-2008` echoes them on the `NO_OFFER` branch.

**Fix:** Extend the `ignoredArgs` echo to every branch where caller rate/units are supplied and rejected.

## NOW-FIXED since the prior sweep

- Prior F-01 portion "custom work can be paid with no work behind it" — **resolved**: `completedHarvestWorkEvidence` now blocks `record_ancillary_income` with `NO_WORK_EVIDENCE` (runtime-confirmed); the remaining gap is only caller-asserted timeliness.
- Prior F-04 "no runtime probe" — **resolved**: seed-1 offer/cost/cap probes now run.

## Fix order

1. F-01
2. F-02
3. F-03
4. F-04
5. F-05
