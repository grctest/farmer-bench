# Findings and fixes — The solar-wind-electricity farmer

## Evidence standard

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.


## Active findings (severity-ranked)

### F-01 — 365-day season evidence never exercises an energy sale (Medium)

**Label: runtime-probed + committed-artifact + source-verified.** Seed-1 scripted scenario `energy_biogas_ecosystem_credits` reports `toolCodes` limited to `settle_ecosystem_credits`, `build_digester`, `settle_biogas_revenue`; committed lens 53 `deltaCents:1320000`, `seed:"3"`, hash shared with lens 54; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1381` injects a power factor consumed only by `src/farmbench/engine/scoring.ts`. The direct dispatcher path is live, so this is an evidence gap, not a dead mechanic.

**Fix:** Add a scripted lane that calls `convert_field_to_energy` then `settle_energy_contracts`, asserts a cash/other_income delta and a perturbed-solar sensitivity, and retire the injected-proxy lane for lens 53.

### F-02 — 40% contracted floor keeps part of revenue flat regardless of weather (Medium)

**Label: source-verified + runtime-probed.** `src/farmbench/engine/diversified-enterprises.ts:105` sets `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`; `:809-817` pays `max(floorCents, meteredCents)`. Seed-1 settlement paid 136,112c against a 48,000c floor with `solarMjSeasonTotal:6380.2`, `windMultiplier:0.7245`.

**Fix:** Publish floor and metered components as separate data fields in `settle_energy_contracts` and `get_enterprise_status`, and add a low-resource counterfactual that lands on the floor.

### F-03 — Decommission debits cash only on explicit all-site retirement (Low)

**Label: source-verified + runtime-probed.** `src/farmbench/tools/registry/diversification.ts:675-747` pays the liability only inside `retire_enterprise {enterpriseId:"energy"}`; runtime seeded call debited 90,000c. No nightly due-day sweep calls it.

**Fix:** Accept a per-site id in `retire_enterprise` and add a nightly sweep on `settlementDueDay` that debits the same payable.

### F-04 — Full-field conversion is unaffordable at seed-1 opening cash (Low)

**Label: runtime-probed.** `convert_field_to_energy {technology:"solar", fieldId:"F-001"}` on the 40-acre parcel is rejected `INSUFFICIENT_FUNDS` (`enablingTool:"borrow_operating_line"`); passing `acres:1` succeeds with -900,000c cash.

**Fix:** Surface the capital requirement and a suggested `acres` size in `buildObservation`/`get_enterprise_status` before conversion, and make the enabling tool explicit in the rejection data (it already is).

## NOW-FIXED since the prior sweep

- Prior F-04 "no runtime probe could be executed" — **resolved**: the seed-1 dispatcher probe now runs via the `bun:sqlite` loader shim and is recorded above as runtime-probed.
- Prior framing "settlement may be flat/advisory regardless of weather" — **resolved as stale**: the live path consumes seeded season solar and wind and posts cash; only the 40% floor remains flat (F-02).
- Prior claim "decommission may stay an advisory note" — **resolved**: `retire_enterprise` debited 90,000c cash at runtime; the remaining gap is the missing automatic sweep (F-03).

## Fix order

1. F-01
2. F-02
3. F-03
4. F-04
