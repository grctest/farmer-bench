# Generator infrastructure asset — FarmBench entity audit

**Entity:** `generator` infrastructure asset (backup power with an auto-transfer seam), annual inspection due day 100. Distinct from the `generator_auto_transfer` automation purchase.
**Fixed evidence setup:** seed 42, current/standard ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed** (no authorized dispatcher probe; no test harness run).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

> **Enhancement pass:** all 9 findings re-derived from current source; confirmed 9,
> corrected 0, invalidated 0, new 0. Runtime not re-probed. See
> `findings-and-fixes.md#enhancement-pass-summary`.

- **Technical support:** Partially functional. Registration installs real capacity/fuel, the 100-day inspection and Night failure write condition, `generatorInfrastructureFactor` is consumed by `generatorUsable`/`powerAvailable`, fuel burn and low-reserve alerts are wired, and NAV carries the asset. The annual overdue clock is arithmetically wrong, infrastructure generators receive no ordinary wear, and inspection-detected failures skip the condition penalty.
- **Economic viability:** Not established, and there is a source-verified pricing inconsistency: registering a generator infrastructure asset costs 100,000c and installs 20 kW/100 L, while the modelled `generator_auto_transfer` automation asset costs 2,800,000c and installs 20 kW/200 L; stacking adds both. No fixed-seed generator economics artifact exists.

## Files

- `stage-01-identity-registration.md` … `stage-11-profit-invariants.md` — one per prompt stage 3 item, with evidence matrix and trace.
- `findings-and-fixes.md` — ranked findings with exact fixes and regression scenarios.
- `verification.md` — coverage, queries, evidence classes and fixed setup.

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. All material claims are `source-verified` unless stated; nothing is runtime-probed.
