# Consequence audit — layer hens and eggs

Scope: the `layer` enterprise and egg/spent-hen/manure outputs, with shared systems
(chores, disease, sale gate, ledger, scoring) traced only as coupling paths.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730 for molt/lay-cycle and year-boundary claims) |
| Runtime | **not re-probed** — no fixed-seed dispatcher probe authorized |

> Run-identity caveat: `lat.md/livestock.md:21` documents that `resolveRunConfig`
> fixes `rulesetId` to `realism_v1` and detail to `individual` for the CLI. The
> prompt's `standard`/`herd` defaults are the audit contract; where they diverge the
> code path (not the prompt) is the authority. **source-verified (doc) / historical**

## Evidence classes

- **source-verified** — read directly in current source with file:line.
- **committed-artifact** — taken from committed docs (`lat.md/`), not rechecked.
- **runtime-probed** — none: nothing was executed.
- **historical** — prior audit/prompt knowledge, not proof.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional). Technical support: the egg-collection, grading, floor-egg
degradation, broodiness and cold-chain storage loops are implemented and
source-verified, and the previously unreadable files (`care.ts`, `scenario.ts`,
`animals.json`) are now confirmed readable - `careStatus` exists at `care.ts:402` and
the opening layer herd `H-001` (60 head, 126 days) is at `scenario.ts:228-242`.
Flock-level NAV is scored through `computeNav` (`scoring.ts:777`). Two Medium
findings remain (floor-egg coop temperature is a constant; egg lots carry no
`holdingTempC`, so warm-storage downgrades are unreachable). Economic result: egg lots
carry a settled grade (`A`/`free-range A`/`B`, `contaminated`) that the sale path
prices from persisted lot and flock state (`registry-livestock-sales.ts:218-298`).

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

## Coverage caveats

- Opening `H-001` 60 layers at 126 days: now re-verified at `scenario.ts:228-242`.
- Per-bird claims above the sentinel cap are explicitly bounded (not exercised here).

## Enhancement pass

Re-verified the 4 findings against current source: 2 confirmed (F04-01, F04-04),
2 corrected (F04-02 evidence completed; F04-03's "symbol does not exist" is wrong),
0 invalidated, 0 new. The verdict is unchanged, but three previously "unverifiable"
stage claims (`care.ts`, opening state, egg sale multipliers) are now source-verified.
