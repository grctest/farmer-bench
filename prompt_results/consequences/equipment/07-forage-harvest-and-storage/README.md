# Consequence audit — forage harvest and storage

Fresh source-first audit of `baler_hay_equipment`, `forage_cutter`, `roller` and
`mulcher`, following cutting, raking and baling through moisture, heating, mold,
feed refusal, cover termination, shared capacity, buyer/end-use refusal, ledger
and NAV.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (seeds `2`/`3` declared, **not executed** — source-only) |
| Ruleset | `standard` audit label; source forces `realism_v1` |
| Opening scenario | [[src/farmbench/engine/scenario.ts#buildStartingState]]: **none of the four implements is in the opening fleet** (`equipment.json#starting_fleet`) |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for multi-season forage/cover legacy |
| Runtime | **not re-probed**: no dispatcher probe authorized; no tests/lint/typecheck/`lat check`/providers |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed** (none),
**historical** (prior reports only).

## Overall verdict

**Partially functional.**

- **Technical support:** forage cut/cure/rake/bale, moisture refusal, storage
  capacity, nightly rot and combustion, wet-bale sale block, lab testing with
  RFV revaluation, feed-cover tracking and emergency purchase, drought wither,
  pasture acres, baler block requeue plus cost reversal, and implement wear are
  wired. The baler's own condition/calibration is not the settlement input, the
  dust/combustion cleanup is unreachable, and the machine spill seam has no
  writer.
- **Economic result:** forage quality and storage losses are priced and posted;
  the baler-calibration debit is applied even after calibration, and emergency
  feed can push cash negative.

## Caveats

- All four implements require acquisition (T1, 0–7 day lead) before the
  baseline can cut, rake or bale; the opening herd and fields exist.
- Prior run replaced; prior findings re-adjudicated in `findings-and-fixes.md`.
