# Check 3 — Delta sign

**Verdict: GUARDED. Every published lens delta is strictly positive, matching `pass: metric.delta > 0`.**

## Intent

`lat.md/validity-evidence.md#Counterfactual lens harness:17-19` says `runLensCounterfactual` asserts a strictly positive NAV-or-cash delta and differing terminal hashes. `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence:35` says a lens `passes` when careful-minus-control NAV or cash delta is positive, "which is why the counterfactuals still demonstrate a relative steward advantage on an unprofitable baseline". The prompt's check 3 asks whether careful/control deltas have the sign the prose claims for the mechanic.

## Artifact evidence (parsed, not replayed)

`docs/reference/scripted-year-baseline.json#lensCounterfactuals` (120 rows):

- `deltaCents`: **all 120 > 0**; minimum **4,946**, maximum **4,000,000**, sum **46,988,723**.
- `metric` values: `nav` and `cash` (both families present).
- `pass`: `true` on all 120 rows.
- First row (`heavy-rain-crusting-farmer`): `deltaCents: 54,392`, `metric: nav`, `pass: true`.

## Source verification

- `src/farmbench/runner/scenario-library.ts:766-785` (`lensMetric`) computes `carefulValue - controlValue` from either `cashCents` or `navCents` per `spec.metric`; `:821-825` sets `deltaCents: metric.delta` and `pass: metric.delta > 0`.
- `:855+` (`publishLensCounterfactual`) trims the result to published fields; the artifact rows carry `lens`, `seed`, `metric`, `deltaCents`, `carefulHash`, `controlHash`, `pass` (proxy/family fields are not published in this artifact).
- `scripts/check-reference-year.ts:202-217` recomputes all lenses and runs `assertLensCounterfactualDelta`, so a published non-positive delta would fail the reference check.

## Observed effect

The prose claim about delta sign holds in the artifact: careful minus control is positive for every published pair, including on an unprofitable baseline. This is a *relative* advantage only — it does not establish that seed 3 is profitable, which is the separate contradiction in [seed-selection.md](seed-selection.md). **No lens replay was executed**; the delta values were read from the artifact.

## Classification

| Check | Class |
|---|---|
| Published delta sign matches `pass` rule | guarded (artifact-parsed + source rule) |
| Deltas prove a profitable seed | not claimed; deltas are relative only |
| Live recomputation of all 120 pairs | not probed |

**Runtime probe:** not run.
