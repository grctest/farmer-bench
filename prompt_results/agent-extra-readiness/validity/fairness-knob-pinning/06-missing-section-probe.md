# Stage 6 — Missing-section probe

## What was done

Built a complete nine-section evidence bundle through `buildValidityEvidence` (public `ops-validity` barrel), confirmed publication, then deleted **one** section at a time and re-ran the release report. Also rebuilt two JSON files and ran the actual public CLI gate command.

## Probe 1 — drop-one-section through the public API

```
FULL_KEYS v1,v2,v3,v4,v5,v6,v7,v8,v9
FULL_PUBLISHABLE true PASSES V1:true,V2:true,V3:true,V4:true,V5:true,V6:true,V7:true,V8:true,V9:true
DROP_V1_PUBLISHABLE false V1 {"id":"V1","pass":false,"evidence":"required evidence was not supplied"}
DROP v1 publishable=false failing=V1
DROP v2 publishable=false failing=V2
... (identical for v3, v4, v5, v6, v7, v8, v9)
```

## Probe 2 — drop V1 through the public CLI

```
$ bun scripts/validity-gates.ts evidence-full.json --pretty
"publishable": true      # V1..V9 all pass
EXIT=0

$ bun scripts/validity-gates.ts evidence-no-v1.json --pretty
"publishable": false
"id": "V1", "pass": false, "evidence": "required evidence was not supplied"
# V2..V9 still pass
EXIT=1
```

## Why it works

`ValidityEvidence` marks every section optional (`gates.ts:146-161`), but `evaluateValidityGates` (lines 186-234) routes each `undefined` section to `missing()` (lines 482-485), which returns `{pass:false, evidence:'required evidence was not supplied'}`. `validityReleaseReport` requires `results.every(r => r.pass)` (`gates.ts:243`). `buildValidityEvidence` (`evidence.ts:48-77`) simply omits a section when its inputs are absent. There is no warning-only path.

## Verdict

- **Works:** dropping any section — including the fairness section — fails closed with a failing gate, not a warning, both through the barrel and through the CLI (exit 1). This matches `lat.md/validity.md#Publication gates` and `lat.md/validity-evidence.md#Automated evidence assembly`.
- **Caveat:** the probe supplies the V1 bundle by hand. Fail-closed on *absence* does not imply the supplied bundle is *truthful* — stages 4, 7 and 8 show it can be null-knobbed or fabricated.
- **Fix:** none for the fail-closed behavior itself; preserve it. Replace the CLI's duplicated inline missing list (`scripts/validity-gates.ts:298-300`) with `missingEvidenceSections` (`evidence.ts:86`) so the two paths cannot drift.
- **Evidence chain:** `scripts/validity-gates.ts:105,293` → `validityReleaseReport` (gates.ts:238) → `evaluateValidityGates` (gates.ts:182) → `missing()` (gates.ts:482); CLI exit codes 0/1 observed.
