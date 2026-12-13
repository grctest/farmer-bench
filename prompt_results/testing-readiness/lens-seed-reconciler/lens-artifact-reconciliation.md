# Lens artifact reconciliation

Objective: for every lens pair in `docs/reference/scripted-year-baseline.json`, check the recorded flags, delta signs and hashes for internal consistency and for agreement with the harness contract. The pairs were **not replayed**; the hashes cannot be regenerated without running the engine.

## Artifact inventory (read from the committed JSON)

- 120 entries, 120 unique `lens` ids.
- `seed`: all `"3"`.
- `pass`: all `true`.
- `metric`: 73 `nav`, 47 `cash`.
- `deltaCents`: 120 values, all `> 0` (min 4,946; max 4,000,000); unique deltas 56.
- `proxy`: present (`true`) on 7 entries, absent on 113.
- All `carefulHash`/`controlHash` are 64-char lowercase hex; no pair has `carefulHash === controlHash`; no careful hash equals another lens's control hash.
- `deltaCents` grouped by `(carefulHash, controlHash)`: all members of a group share metric and delta (no same-hash/different-delta entries).

## Consistency checks against the harness contract

| Check | Contract location | Artifact observation | Verdict |
| --- | --- | --- | --- |
| `pass` iff delta > 0 | `scenario-library.ts:930` (`pass: metric.delta > 0`) | all deltas positive, all pass true | consistent |
| arms differ | prose `lat.md/validity-evidence.md:17` ("differing terminal hashes") | no pair with equal hashes | consistent, but not explicitly enforced (F-51-3 note) |
| one seed for all pairs | `scenario-library.ts:899` | all `"3"` | consistent |
| 120 lenses published | `lat.md/validity-evidence.md:15` | 120 entries | consistent |
| split 55 environmental / 65 sales | `lat.md/validity-evidence.md:17` | not recorded in the artifact; cannot be verified without executing the registry | **not verified** |
| positive delta | `scenario-library.ts:930`, `check-reference-year.ts:1015-1017` | all positive | consistent |
| distinct lens evidence | implied by "one spec per lens" | **62 unique arm-hash pairs only**; 77 lenses share their pair with another lens | **gap** |

## Duplicate evidence

Grouping by `(carefulHash, controlHash)`:

- 62 unique pairs for 120 entries.
- Group sizes > 1: `12, 11, 8, 8, 5, 4, 4, 3, 2 x10` - 77 entries.
- Example: 11 environmental lenses (`rainfall-regime-farmer`, `soil-erosion-runoff-farmer`, `flood-waterlogging-farmer`, `soil-texture-water-physics-farmer`, `nutrient-sufficiency-uptake-farmer`, `dryland-water-stress-farmer`, `wind-drift-downwind-exposure-farmer`, `drought-pasture-failure-livestock-farmer`, `storm-tile-blowout-farmer`, `irrigation-winterisation-farmer`, `spatial-convective-rain-farmer`) all record `deltaCents: 142479` with the same two terminal hashes, although each declares a different `seam` string.
- Source cause: `src/farmbench/runner/lifecycle-drivers-environmental.ts:426-440` (`soilLens`) applies only the patch passed in; many lenses pass the same `FERTILE`/`DEPLETED` patches (`:745-760`) and differ only in their `seam` label and arm labels. The named seam is therefore not what is being priced.

## Published fields

`src/farmbench/runner/scenario-library.ts:962-982` (`publishLensCounterfactual`) records only `lens`, `seed`, `metric`, `deltaCents`, `carefulHash`, `controlHash`, `pass` and optional `proxy`. The arm NAV/cash values (`:920-925`) are dropped. Consequently the artifact cannot be used to recompute the delta sign or magnitude; `assertLensCounterfactualDelta` (`:985-1018`) compares the recorded delta against a fresh run and trusts the run.

## Mechanic scenarios (same artifact)

12 scenarios, 12 bands, seed `1` for all. Ratios `terminalNavCents/openingNavCents` all fall inside the committed 0.5-3.0 band; every `ledgerBalanced` is true; every core scenario has `targetValueFlowCents > 0`; every `terminalNavCents - openingNavCents == profitCents`. However 12 scenarios produce only 11 distinct `finalHash` values: `pulse_grain_sale` and `specialty_ip_malting_sale` both end at the same hash with profit 8,148 and target flow 46,000 cents (the malting scenario's extra `get_malting_n_guidance` call is read-only, so the two settle identically).

## Not verified

- Terminal hashes against a fresh replay (runtime not re-probed).
- The 55/65 family split and the per-lens seam claims inside the transforms.
- Whether any duplicate group is intentional equivalence (documented nowhere in the artifact).
