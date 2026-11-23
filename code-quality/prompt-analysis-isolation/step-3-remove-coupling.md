# Step 3 — Remove coupling (PROPOSED ONLY — nothing applied)

This step records the exact proposed edits. Per the audit banner, **none were
applied**; each item is a proposal for a later authorized implementation pass.
See [findings-and-fixes.md](findings-and-fixes.md) for severity and full evidence.

## 3.1 Proposed removal — production file-size gate baseline

**File:** `scripts/file-size-baseline.json` (lines 2-3) and
`scripts/check-file-length.ts` (`collectOversized()`, line 38 skip rule).

Why a plain deletion is wrong: `scripts/check-file-length.ts:21-27` enumerates
`git ls-files -z --cached --others --exclude-standard`; both audit evidence files
are tracked (verified), so `collectOversized()` currently reports them as
oversized. Deleting only the baseline entries would make the gate fail with two
"new oversized file" violations.

Proposed change (two coordinated edits):

1. In `scripts/check-file-length.ts#collectOversized`, immediately after the
   existing line 38 skip:

   ```ts
   if (filePath.startsWith('lat.md/')) continue;
   ```

   add an audit-output skip (same rationale as the prose/code distinction):

   ```ts
   const AUDIT_OUTPUT_PREFIXES = [
     'agent-readiness/',
     'agent-readiness-v2/',
     'agent-readiness-v3/',
     'agent-sales-readiness/',
     'agent-environmental-readiness/',
     'agent-extra-readiness/',
     'testing-readiness/',
   ] as const;
   // ... inside the loop, next to the lat.md/ check:
   if (AUDIT_OUTPUT_PREFIXES.some((prefix) => filePath.startsWith(prefix))) continue;
   ```

2. Delete these two entries from `scripts/file-size-baseline.json`:

   ```
   "agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json": 1558,
   "agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.raw.txt": 1560,
   ```

Expected after implementation: `bun run file-size` reports 9 baselined oversized
files instead of 11, with no `agent-extra-readiness/` path in any production
config. (Running `bun run file-size --update` in the implementation pass will
rewrite the baseline; do not do it during analysis.)

## 3.2 Proposed rewording — documentation links to audit artifacts

### `lat.md/agent-readiness.md:49` (also fixes a `lat check` failure)

Current:

> The set is indexed in [[prompts/environmental-prompts/README.md]] and is
> deliberately not yet run, so no `agent-readiness/environmental-*` audit folders exist.

Proposed replacement (drops the prompt-folder link and the audit-folder naming,
keeps the capability statement):

> Each prompt targets one implemented or documented environmental seam. The set
> is deliberately not yet run; the environmental seams themselves are documented
> in [[environmental-systems]] and [[weather]].

Alternative minimal fix if an index link must be kept: change only the broken
target from `[[prompts/environmental-prompts/README.md]]` to
`[[environmental-prompts/README.md]]` (the path that actually exists). This makes
`lat check` pass but retains a prompt-folder reference; the stricter replacement
above is preferred for isolation.

### `lat.md/scheduler.md:69`

Current:

> The agent-readiness audit at [[agent-readiness/large-crew-multi-foreman-farmer/findings-and-fixes.md]] records the verified implemented-state gap and its proposed fix.

Proposed replacement (describes the capability/gap, links to source symbols):

> The foreman staffing caveat is an open design item, not shipped behavior:
> [[src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL]] bounds direct
> reports, but [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]]
> derives slots only from hands and the serviceable fleet.

This preserves the "gap exists" meaning while naming the implemented seams.

### `lat.md/crop-operations.md:51`

Current ending:

> Remaining gap: `processHarvestLot` still leaves a zero-quantity graded lot that no sale tool accepts. This is tracked in `agent-readiness/greenhouse-specialty-crop-farmer/findings-and-fixes.md`.

Proposed replacement ending:

> Remaining gap: `processHarvestLot` still leaves a zero-quantity graded lot that
> no sale tool accepts; the graded-lot lifecycle is incomplete on the shipped
> sale path.

The existing "Remaining gap" sentence is kept verbatim; only the audit-tracking
sentence is replaced with a self-contained statement.

### `lat.md/agent-readiness.md:21` (follow-on to test renames)

Current phrase: `regression suites under \`tests/unit/agent-readiness-*.test.ts\``.

Proposed: replace the glob with behavior-based names once F-05 renames land, e.g.
`regression suites under the apiary-observation, night-settlement, irrigation-date,
and forage-economics test modules`. Do **not** edit this line until the test
files are actually renamed (dependency order in findings-and-fixes.md).

## 3.3 Proposed test naming / docstring rewording

Replace audit-lineage labels with the behavior already asserted in each file's
`describe`/`test` names. Exact current → proposed first-line/docstring changes:

| File | Current text | Proposed replacement |
|---|---|---|
| `tests/unit/agent-readiness-crossfile.test.ts:1` | `Cross-file agent-readiness-v2 regression tests for wave 3 fixes.` | `Cross-file regressions for night settlement, forage status and lease renegotiation contracts.` |
| `tests/unit/agent-readiness-v2-crossfile.test.ts:1` | `Focused cross-file regressions for the agent-readiness-v2 remaining fixes.` | `Cross-file regressions for apiary/herd observation fields, processor slots and elevator hints.` |
| `tests/unit/agent-readiness-wave-c.test.ts:1,11` | `wave-C agent-readiness fixes (water, scripted sale, regrade, postharvest, root units)` / `describe('wave-C agent-readiness fixes')` | `Irrigation-date, scripted-sale, regrade and root-storage regressions` / `describe('water, sale and post-harvest regressions')` |
| `tests/unit/agent-readiness-wave-h.test.ts:1` | `Focused regressions for the agent-readiness-v2 wave-H fixes.` | `Regressions for night-automation carry-over, opportunity rotation and farm-plan amendments.` |
| `tests/unit/engine/agent-readiness-v2-crossfile.test.ts:1` | `Cross-file agent-readiness-v2 regression coverage for engine seams.` | `Engine regressions for amendment-N amortization, cover termination and manure/curing profiles.` |
| `tests/unit/engine/agent-readiness-wave-g.test.ts:1` | `Wave G livestock/apiary agent-readiness regression tests.` | `Poultry production and cattle/species plumbing regression tests.` |
| `tests/unit/engine/wave-e-agent-readiness.test.ts:1` | `Wave-E agent-readiness regression tests: amendment N rate and forage economics.` | `Amendment-N credit and forage-economy regression tests.` |
| `tests/unit/engine/wave-i-certifications-programs.test.ts:1,47,258` | `Wave I agent-readiness fixes` and `describe('wave I certification and program fixes')` / `describe('wave I ecosystem and finance tool fixes')` | `Certification, program, ecosystem and finance tool regressions` / `describe('certification and program fixes')` / `describe('ecosystem and finance tool fixes')`. Also update the three `// @lat:` backlinks at lines 46, 257, 444 to existing `lat.md/tests/**` section ids (they currently fail `lat check`). |

File renames (only in the implementation pass, with `@lat` backlinks preserved
since they reference spec sections, not filenames):

```
tests/unit/agent-readiness-crossfile.test.ts      -> tests/unit/night-settlement-contracts.test.ts
tests/unit/agent-readiness-v2-crossfile.test.ts   -> tests/unit/apiary-observation-levers.test.ts
tests/unit/agent-readiness-v2-crew-solo.test.ts   -> tests/unit/crew-solo-settlement.test.ts
tests/unit/agent-readiness-v2-p2-crossfile.test.ts-> tests/unit/p2-crossfile-contracts.test.ts
tests/unit/agent-readiness-wave-c.test.ts         -> tests/unit/water-sale-postharvest.test.ts
tests/unit/agent-readiness-wave-h.test.ts         -> tests/unit/night-automation-carryover.test.ts
tests/unit/engine/agent-readiness-v2-crossfile.test.ts -> tests/unit/engine/amendment-manure-profiles.test.ts
tests/unit/engine/agent-readiness-p2-value-regenerative.test.ts -> tests/unit/engine/value-added-regenerative.test.ts
tests/unit/engine/agent-readiness-wave-g.test.ts  -> tests/unit/engine/poultry-species-plumbing.test.ts
tests/unit/engine/wave-e-agent-readiness.test.ts  -> tests/unit/engine/amendment-forage-economics.test.ts
```

Keep the domain-predicate `readiness` tests unchanged (`bees.test.ts:715`,
`advanced-reproduction.test.ts:65`, `livestock-breeding-health.test.ts:677`,
`phenology-maturity-sweep.test.ts:425`) — those are legitimate (C-06).

## 3.4 What is deliberately NOT proposed

- No edit to `src/**` — zero couplings found; no import/path constant to delete.
- No edit to the prompt folders or audit output folders themselves (scope guardrail §5).
- No deletion of the readiness concept docs (`lat.md/agent-readiness.md`,
  `lat.md/testing-readiness.md`) or their index entries in `lat.md/lat.md`.
- No rewrite of `CHANGELOG.md` history, `plans/`, `deferred/`, or generated files.
- No physics, value, seed, draw-order, system-order, golden, or hash change.
