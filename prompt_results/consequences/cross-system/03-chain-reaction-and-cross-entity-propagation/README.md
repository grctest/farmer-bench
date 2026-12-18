# Consequence audit 03 - chain reaction and cross-entity propagation

## Scope

How one local failure travels through shared people, equipment, water, soil, air, neighbours, storage and finance into a farm-wide loss. A hop counts only when a persisted field at the source is read by a live consumer at the target. Eight couplings are traced: animal -> herd/cohort, herd -> buyer/processor, wet grain -> bin/dryer/buyer, broken machine -> missed window, water -> soil -> crop, air/drift -> neighbour, shared people -> capacity, and storage/finance -> NAV.

## Run identity

| Knob | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` declared, not executed) |
| Ruleset | single realism mode, `realism_v1` (the only ruleset; the prompt's `standard` label is historical) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, canonical opening) |
| Observability | `full` |
| Livestock detail | `herd` (audit default; the engine's single-mode default is `individual` via `resolveLivestockDetail`) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for next-season cascades |

Runtime is **not re-probed**: no probe was authorized, so no seed was executed and no state hash is claimed. No tests, lint, typecheck, `lat check`, full checks or live providers were run.

## Evidence classes

- **source-verified** - read directly from `src/farmbench/**` in this session.
- **committed-artifact** - read from `lat.md/`, root `README.md`, `CHANGELOG.md` or committed reference artifacts under `docs/reference/`.
- **runtime-probed** - none. No authorized probe exists in this audit.
- **historical** - prior `prompt_results/` reports (the 2026-12-16 copy of this folder). Used only as leads, never as current truth.

Every material claim in the deliverables carries one of these labels. Gate tables group the required trace fields into named columns: tool/action + availability + handler; engine mutation + scheduler/Night caller; persisted carrier + observation/alert; recovery; buyer/disposal gate; ledger/NAV; exact symbols; evidence class.

## Overall verdict: Partially functional

All eight coupling paths are real, persisted and read by a live consumer somewhere along the chain, and seven of the eight are complete end to end. The herd -> replacement -> buyer hop is broken for confirmed material-vector episodes: the farm-level `HealthEpisodeState` keeps the retired herd id, so after the 14-day pending-marker window only the episode row - which the replacement can no longer match - carries the quarantine. Secondary gaps are readout/observability mismatches (drift terms authority, notice enabling-tool mappings, advertised crew slots for unavailable hands), not missing settlement.

## Technical-support result

**Sound.** Every traced origin is reachable from a public tool or a Night path; every mutation is a persisted field; every compounding loop is clamped or capped; every settlement path is once-keyed or explicitly reconciled; and the canonical tick order plus seed-addressed RNG remove harness-level nondeterminism. No unbounded snowball, double posting or harness fault was found in the traced paths (source-verified). A full 730-day runtime termination is not verifiable without a probe.

## Economic result

**Partially sound.** The wet-grain, machinery, water, drift, people and finance chains all price their losses into inventory value, cash, payables or NAV exactly once. The exception is the replacement-herd path: a confirmed material-vector episode can stop blocking a replacement's sale after 14 days, so the quarantine-driven hold/mortality settlement is skipped rather than paid. Drift standing reaches reputation and named buyers, but `communityTermsMultiplier` is a readout without a settlement consumer; the reported `DriftComplaintChain.termsMultiplier` is the price multiplier, not the documented terms multiplier.

## Coverage caveats

- Source-first audit of the eight named couplings; the full tool registry (~1,200 entries) was not re-walked.
- No runtime replay: all verdicts are source-derived. Determinism, year-boundary and 730-day claims rest on source structure plus committed reference artifacts, not execution.
- Prior folder contents were read as historical leads; all deliverables here were re-derived from current source.
- Per-path depth varies with the size of the owning modules (e.g. `observe.ts` is 4,826 lines); only the symbols named in the prompt plus their callers were read in full.
