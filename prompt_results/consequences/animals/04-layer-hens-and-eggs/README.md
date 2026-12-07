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

**Partially functional.** Technical support: the egg-collection, grading, floor-egg
degradation, broodiness and cold-chain storage loops are implemented and
source-verified. Several flock-level consequences (disease → depopulation →
indemnity settlement, NAV posting, care-status observation) could not be verified
in this environment (`care.ts` and `animals.json` are unreadable here; runtime was not
re-probed). Economic result: egg lots carry a settled grade (`A`/`free-range A`/`B`,
`contaminated`) that the sale path prices; cold-chain downgrade only triggers when a
holding temperature is stamped on the lot, which is a seam (see findings).

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

## Coverage caveats

- Opening `H-001` 60 layers at 126 days: prompt-supplied; `engine/scenario.ts` is
  unreadable in this environment, so the opening state is **not re-verified**.
- Per-bird claims above the sentinel cap are explicitly bounded (not exercised here).
