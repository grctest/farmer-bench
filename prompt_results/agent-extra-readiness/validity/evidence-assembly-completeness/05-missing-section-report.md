# Stage 5 — Missing-section report

## Contract

`src/farmbench/validity/evidence.ts#missingEvidenceSections` (evidence.ts:86-92) is documented as "Summarizes missing gate sections for a CI artifact," but its implementation is:
```ts
return validityReleaseReport(evidence)
  .results.filter((result) => !result.pass)
  .map((result) => result.id);
```
It therefore returns **every failing gate id**, including sections that were supplied but failed. It cannot distinguish "absent" from "present but bad," which is the distinction the completeness lens depends on.

## Live-caller chain

```
src/farmbench/validity/evidence.ts:86  missingEvidenceSections (definition)
  -> src/farmbench/public/ops-validity.ts:13  (re-export only)
     -> src/farmbench/public/validity.ts:3 -> src/farmbench/index.ts:16
     -> src/farmbench/ops-surface.ts:7 -> src/farmbench/public/ops.ts:3
```
No production caller; no blocking decision consumes the array. In `scripts/validity-gates.ts#runCollection` the equivalent array is recomputed inline at lines 298-300 (`missing: report.results.filter(r => !r.pass).map(r => r.id)`) and printed, but nothing on the release side reads it.

## Probe result

- P1 (partial base): `missing=["V1","V2","V3","V4","V5","V8"]` — these really are absent, so the output happens to be correct.
- P2 (`base-mask.json`): V7 and V9 **were supplied** (bogus values) and failed; the report nevertheless returned `missing=["V1","V2","V3","V4","V5","V7","V8","V9"]`, labeling supplied-but-failing sections as missing. Probe exit 1.
- Public-surface probe (`helper-probe.ts`): `missingEvidenceSections` reproduced the same arrays for both bundles.

## Verdict

**Broken semantics and unwired.** The report is advisory JSON; no release path consumes it, and its name misrepresents failing sections as missing ones.

## Fix

See **F3** in [findings-and-fixes.md](findings-and-fixes.md).
