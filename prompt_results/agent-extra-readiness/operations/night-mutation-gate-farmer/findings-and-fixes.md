# Findings and fixes — Night mutation gate

Lens: Night blocks mutations while reads, dry runs and phase advance survive; aliases and batches cannot slip past the gate.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| NG-01 | High | Dry-run previews of mutation tools are blocked during Night | Source-verified |
| NG-02 | Low | Stale claim: aliases cannot bypass the gate | Source-verified (claim corrected) |
| NG-03 | Low | Stale claim: batches re-enter the gate per call | Source-verified (claim corrected) |
| NG-04 | Medium | No fixed-seed Night probe executed; claim is source-only | Scope note |

## Detail

### NG-01 — Dry-run previews of mutation tools are blocked during Night (High; Source-verified)

**Evidence:**

- `src/farmbench/runner/dispatcher.ts:1016` — `rejectionRead = isReadOnlyTool(tool)`.
- `dispatcher.ts:1064-1084` — night gate rejects when `phase !== "reflection" && !isInteractivePhase(clockPhase) && !rejectionRead && name !== "end_phase" && name !== "end_day"`. No `dry_run` exemption.
- `src/farmbench/tools/dry-run.ts:60-78` — `withDryRun` spreads the tool and does not set `readOnly:true`; `src/farmbench/tools/registry-types.ts:127-129` — `isReadOnlyTool` only recognises explicit `readOnly:true` or a `get_` name.
- `lat.md/simulation.md#Phase clock` and `lat.md/tool-domains.md#Dry run` state that dry-run previews remain callable at Night.

**Impact:**

- An agent cannot safely preview a Night-blocked mutation; the documented planning path is unavailable exactly when it is most needed.
- `invokeDryRun` itself is side-effect free (`dry-run.ts:27-57`) but only direct callers can reach it.

**Fix:**

- Add `&& asRecord(args)["dry_run"] !== true` to the night-gate condition in `invokeToolCore`, while keeping the write suppression in `invokeDryRun`; add a dispatcher test for a Night dry-run of a mutation tool.

### NG-02 — Stale claim: aliases cannot bypass the gate (Low; Source-verified (claim corrected))

**Evidence:**

- `src/farmbench/runner/dispatcher.ts:971-998` — `findTool(name)` is the only lookup; unknown names return `UNKNOWN_TOOL` and triple failures lock.
- `src/farmbench/runner/perturbation.ts:119-133` — `canonicalToolName` strips `_v2` aliases before dispatch; `translatePerturbedCall` maps calls back at the provider boundary (`perturbation.ts:169+`).

**Impact:**

- There is no dispatcher-level alias table that could inherit a one-time gate check; canonical names are resolved after translation.

**Fix:**

- Keep alias translation before dispatch and cover it with a Night-phase alias test.

### NG-03 — Stale claim: batches re-enter the gate per call (Low; Source-verified (claim corrected))

**Evidence:**

- `src/farmbench/runner/dispatcher.ts:1645-1653` — `invokeBatch` calls `invokeToolInternal` for each call.
- `dispatcher.ts:880` — `invokeToolInternal` calls `invokeToolCore`, where the Night gate lives; rollback via `restoreSessionMutable` on first failure (`dispatcher.ts:1654-1667`).

**Impact:**

- Each atomic call re-enters all guards; a batch cannot inherit a one-time allow decision.

**Fix:**

- No code change; the premise is stale.

### NG-04 — No fixed-seed Night probe executed; claim is source-only (Medium; Scope note)

**Evidence:**

- `bun` is not on PATH; no `farmbench run --seed 1` dispatcher session was created.
- A direct `invokeToolCore` probe was attempted but a full `FarmRun`/catalog and `gridWorld` are required; no result is claimed from it.

**Impact:**

- Runtime evidence is absent for this lens; all findings are source-verified.

**Fix:**

- Run a seed-1 scripted session, force `clock.phase = "night"`, and record the codes for `get_observation`, a dry-run mutation, a plain mutation and `end_phase`.

## Verification method

- **Source-verified**: direct reads of the cited `src/` symbols and their live-caller chains; line numbers refer to the current checkout.
- **Runtime-probed**: Node 26 native TypeScript stripping (`node --input-type=module`, with a `bun:sqlite` loader shim where the import graph required it). No live model provider was invoked; no fixed-seed `farmbench` dispatcher run was performed because `bun` is not on PATH in this environment.
- Probes used deterministic in-process inputs only; the seed is not a factor in these pure-function probes.
