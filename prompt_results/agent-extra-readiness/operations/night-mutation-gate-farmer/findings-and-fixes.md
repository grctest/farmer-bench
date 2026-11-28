# Findings and fixes — Night mutation gate

Lens: Night blocks mutations while reads, dry runs and phase advance survive; aliases and batches cannot slip past the gate. Re-verified against current `src/` this run; stale content replaced.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| NG-01 | High | Dry-run previews of mutation tools are blocked during Night | OPEN — source-verified + runtime-probed |
| NG-02 | Low | Stale premise: aliases can bypass the gate | RESOLVED — source-verified |
| NG-03 | Low | Stale premise: batches re-enter the gate per call | RESOLVED — source-verified |
| NG-04 | Medium | No fixed-seed Night probe executed | RESOLVED — bun probe captured |

**Open findings: 1 (High). Two stale premises and one scope note resolved.**

## Detail

### NG-01 — Dry-run previews blocked at Night (High; source-verified + runtime-probed)

- `src/farmbench/runner/dispatcher.ts:1068-1074` — Night gate checks `!rejectionRead` and exempts only `end_phase`/`end_day`, with no `dry_run` exemption.
- `src/farmbench/tools/dry-run.ts#withDryRun:60-67` — spreads the tool without `readOnly:true`; `src/farmbench/tools/registry-types.ts#isReadOnlyTool` recognises only explicit `readOnly:true` or `get_` names.
- **runtime-probed** — forced-Night seed-1 session: `pause_work_order {id:'WO-999', dry_run:true}` → `PHASE_NOT_ALLOWED`.
- **Impact** — an agent cannot safely preview a Night-blocked mutation; `invokeDryRun` is side-effect free but unreachable from the dispatcher.
- **Fix** — add `&& asRecord(args)['dry_run'] !== true` to the gate condition, keeping write suppression in `invokeDryRun`, plus a dispatcher Night dry-run test.

### NG-02 — Stale alias premise resolved (Low; source-verified)

- `findTool(name)` is the only dispatcher lookup; `src/farmbench/runner/perturbation.ts#canonicalToolName` strips `_v2` before dispatch. No inherited one-time check exists.

### NG-03 — Stale batch premise resolved (Low; source-verified)

- `dispatcher.ts:1666-1670` `invokeBatch` calls `invokeToolInternal` per call, which re-enters `invokeToolCore` and the Night gate, with rollback on first failure.

### NG-04 — Scope note resolved (Medium)

- `bun` available at `/workspace/.bun/bin/bun` v1.4.5; forced-Night seed-1 call codes captured (stage 8).

## Now-fixed items (previous claims that no longer hold)

- " A mutation can slip through under an alias " — **resolved**: canonical lookup only.
- " A batch can inherit a one-time allow decision " — **resolved**: every batched call re-enters the gate.
- " No runtime probe possible " — **resolved**: fixed-seed Night session captured.

## Verification method

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5, `seed=1`, session clock forced to Night; no live model provider invoked.
