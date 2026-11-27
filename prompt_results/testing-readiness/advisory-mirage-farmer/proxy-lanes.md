# Proxy lanes collapse

**Verdict: LABELLED, NOT CREDITED (pass with an evidence caveat).** Proxy lanes are marked `proxy:true` and the frozen reference carries none of the 14 v6 persona ids; deleting the proxied seam transform should leave no private NAV credit.

## Design intent

[[lat.md/v6-remediation.md#Evidence and counterfactual lanes]]: "The `proxy` field is the explicit admission that a mechanic is advisory-only"; "Advisory-only persona mechanics are labeled `proxy: true` in the v6 counterfactual lanes instead of receiving arbitrary NAV credits." [[lat.md/validity-evidence.md#Counterfactual lens harness]] documents the 120-entry published lens set.

## Source trace (source-verified)

- `src/farmbench/runner/lifecycle-drivers-environmental.ts:1589` `V6_PERSONA_LENSES` (14 specs); `:1769` `V6_PERSONA_LENS_IDS`; `:242,1455` set `proxy:true` in the spec shape.
- `src/farmbench/runner/scenario-library.ts:825,874` preserve `proxy` through `publishLensCounterfactual`; `runLensCounterfactual` sets `pass` only when the careful-minus-control metric is strictly positive and terminal hashes differ ([[lat.md/v6-remediation.md#Evidence and counterfactual lanes]]).
- `docs/reference/scripted-year-baseline.json` was parsed directly: `lensCounterfactuals.length = 120`, entries with `proxy === true` = **7**, entries whose id starts with `v6-` = **0**. A sample entry records `lens`, `seed:'3'`, `metric:'nav'`, `deltaCents`, `carefulHash`, `controlHash`, `pass:true`.
- `scripts/check-reference-year.ts` recomputes the 120 pairs and fails on drift or non-positive delta ([[lat.md/validity-evidence.md#Counterfactual lens harness]]).

## Observed state changes / rejection codes (source-derived)

- A proxy lane prices the nearest existing live seam (herd value, lot grade, traceability, crop yield, machine resale) rather than inventing a credit; the delta is an artifact of that transform, not a settlement the engine books for the mechanic itself.
- With no proxied seam transform, the paired arms share state and the delta should be zero — **needs runtime confirmation**, because this audit did not execute the lens harness (filesystem `EIO`).
- Publication effect: the frozen artifact has no `v6-` lens ids, so a one-off persona replay cannot silently enter the published baseline.

## Assessment

The labelling and artifact separation hold. The only caveat is evidentiary: 7 of the 120 published lenses are proxies, so a reader must not interpret every positive `deltaCents` as a live settlement of the named mechanic. Low finding AM-1 recorded in [findings-and-fixes.md](findings-and-fixes.md).
