# Zone-commit farmer audit

Narrow lens: per-zone effects compose exactly once into the whole-field multiplier through the public surface and a 365-day season.

- Prompt: `prompts/extra-prompts/operations/06-zone-commit-farmer.md`
- Source: `src/farmbench/engine/scheduler/zone-commit.ts`, `src/farmbench/engine/crop-zone-commit.ts`, `src/farmbench/engine/scheduler/index.ts`
- Design docs: `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/engine-support.md#Zone commits and spatial health`
- Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Overall verdict: **Partially functional** -> **Partially functional** (unchanged)

### Enhancement pass
Re-verified every finding against current source: 4 confirmed, 0 corrected, 0 invalidated, 1 new (Medium: the zoned till path flips whole-field lime incorporation without applying the pH credit). Counts: 4/0/0/1. The original verdict stands.

Zone commits are live and idempotent on the C-owned path: `applyZoneCompletion` checks the commit bit first and returns the identical state reference on replay, and it is invoked from the scheduler advance loop. Composition is exact only when the zone plan covers the full order acreage, and the D/E companion commit has no internal idempotency guard.

### Technical result
- Commit-bit-first idempotency for C-owned ops: source-verified functional.
- Exactly-once for D/E ops: caller-dependent, Medium.
- Multiplicative composition with a headland remainder: incomplete, Medium.
- No single observable "whole-field multiplier": Low.

### Economic result
Not a profitability audit. Under-applied zone effects (headland remainder) would bias field-condition outcomes, but no economic loss was measured in a fixed-seed year.

## Stage index
1. [Orientation](stage-1-orientation.md)
2. [Zone factor](stage-2-zone-factor.md)
3. [Completion](stage-3-completion.md)
4. [Idempotency](stage-4-idempotency.md)
5. [Partial coverage](stage-5-partial-coverage.md)
6. [Composition](stage-6-composition.md)
7. [Spatial health](stage-7-spatial-health.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
