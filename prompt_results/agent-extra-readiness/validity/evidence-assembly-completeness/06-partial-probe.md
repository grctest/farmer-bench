# 06 — Partial-probe

Publish a bundle with sections removed via `--collect --base`; does the release block?

## Probe 1 — `--collect` with an empty base (`runtime-probed`)

```
bun scripts/validity-gates.ts --collect \
  --base prompt_results/.../probes/base-empty.json \
  --out  prompt_results/.../probes/collect-empty.out.json
```

Observed (18m32s, exit `1`):

- `kind: validity_evidence_collection`, `publishable: false`, `verifiersSatisfied: false`
- evidence keys: `["v6","v7","v9","v13","catalogProvenance"]`
- per-gate: V6 `true`, V7 `true` (`strategies=23; seeds=4; original false; recomputed=match`), V9 `true`, V11 `true` (recomputed nightly), V1–V5/V8 "required evidence was not supplied", V13 `false` (`executed=mismatch`)
- `missing: ["V1","V2","V3","V4","V5","V8","V13"]`
- V12 absent from the report entirely
- `performanceParity.pass: true`

## Probe 2 — publish the collected evidence (`runtime-probed`)

```
bun src/farmbench/cli.ts publish --evidence probes/evidence-from-collect-empty.json
```

Observed (exit `1`):

```
allowed: false
evidenceComplete: false
reason: "gates failed: V1,V2,V3,V4,V5,V8,V13,V10,V11"
```

The incomplete bundle is blocked, as intended.

## Probe 3 — supplied V12 is rejected by `--base` (`runtime-probed`)

```
bun scripts/validity-gates.ts --collect --base probes/base-v12.json
-> Unable to read base validity evidence: unsupported key in --base evidence: v12  (exit 1)
```

`scripts/validity-gates.ts#normalizeEvidenceBase` only permits `v1`–`v10` plus the flat input keys; `nightly`/`disclosure`/`v11`/`v12`/`v13` are rejected. Combined with the fact that the collector never builds disclosure evidence, **`--collect` can never produce a complete strict bundle**, even with all external sections supplied.

## Probe 4 — can `--base` mask a gate? Two answers (`runtime-probed`)

- **V7 dominance: closed.** A forged `v7` (`strategies: 4, seeds: 4, obviousRiskFreeDominant: false`) evaluates `pass:false` with `recomputed=mismatch` because `evaluateDominance` (`gates.ts:1113`) compares against the live `collectDominanceEvidence(4)` result `{strategies:23, seeds:4, false}`. A matching value passes. The suspected `--base`-substitutes-for-live-V7 seam is not open.
- **V4 golden coverage: open.** `buildValidityEvidence({ golden: {} })` evaluates `V4 pass:true`; so does `{ anythingAtAll: true }`. `evaluateGolden` (`gates.ts:1033`) only checks that no supplied value is non-`true`; it does not require the six named keys and has no verifier. A `--base` file carrying `"v4": {}` therefore satisfies V4 without any golden fixtures. The evidence string still claims "golden fixtures cover opening/terminal NAV, assets, liabilities, Day-365 crops and bankruptcy".

## Verdict

Removing V1–V5/V8 blocks the release (exit 1) — the breach signal works. But the probe also exposes that the complete path is unreachable (V12/V13) and that `--base` can mask V4 with an empty object.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: partial removal blocks; base substitution is closed for V7 but open for V4; collection cannot reach a passing bundle.
