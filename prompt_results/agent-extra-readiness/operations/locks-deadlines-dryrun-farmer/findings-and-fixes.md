# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. Runtime probes were not run in this batch (see [verification.md](verification.md)).

## Summary

| ID | Severity | Finding |
| --- | --- | --- |
| F1 | Medium | `advance_one_day` dry run reports no change and costs no round |
| F2 | Low | Documented `rest_until_fit` tool has no source registration |
| F3 | Low | Three-strike lock ignores boundary rejections |
| F4 | Low (latent) | `invokeDryRun` does not isolate `context` (grid world, db) |

Counts: Critical 0, High 0, Medium 1, Low 3.

---

## F1 - `advance_one_day` dry run is unfaithful and free (Medium)

**Evidence.** `dispatcher.ts:1305-1317` special-cases `advance_one_day` with `dry_run: true` and returns `stateChanged: false`, `previewChanges: []`, `previewDigest: snapshotCached(session).stateHash`, before the real advance at `:1375-1421`. The tool is registered in the `labor` domain (`src/farmbench/tools/registry/labor.ts:880-887`), which is in `DRY_RUN_DOMAINS` (`registry.ts:218-230`), so the flag is admitted by `tool-validation.ts:292`. The early return bypasses `chargeSessionRound` (`dispatcher.ts:1605-1606`).

**Impact.** An agent that previews a day advance is told nothing would change, although a day advance runs the full phase cascade. The preview is also unbounded by the round budget.

**Fix.** Simulate the cascade on a cloned run and report the real diff, or reject `dry_run` for `advance_one_day` (the clock-owned `end_phase`/`end_day` already reject it because `clock` is not a dry-run domain).

## F2 - `rest_until_fit` is documented but not implemented (Low)

**Evidence.** `lat.md/tool-catalog.md:47` states that `rest_until_fit` (order 47.1) is dispatcher-owned, and `lat.md/tool-domains.md:23` says it refuses `dry_run`. No registration or handler exists in `src/farmbench` (grep for `rest_until_fit` returns only those two doc lines); the labor registry has `rest_worker` (`registry/labor.ts:830`) and `advance_one_day` (`:880`).

**Impact.** Documentation describes a seam with no live caller - a published name that cannot be invoked. Agents see the tool list from the registry, so they are not blocked, but the docs misstate the surface and the dry-run exception.

**Fix.** Remove the `rest_until_fit` references or implement/rename the tool and attach the documented dry-run refusal.

## F3 - Boundary rejections do not feed the three-strike lock (Low)

**Evidence.** The lock is checked against `session.failureCounts` (`dispatcher.ts:1250`) and the counter increments only at the end of `invokeToolCore` for non-ok handler results (`dispatcher.ts:1612-1617`). Early returns for validation (`:1270-1302`), phase gates (`:1232-1247`) and budget (`:1017-1030`) bypass the increment; only `UNKNOWN_TOOL` has its own counter (`:1089`).

**Impact.** Repeating the same malformed call never reaches `LIMIT_REACHED`; the agent burns rounds until the phase budget closes. The documented three-strike protection under-delivers for agent-input errors.

**Fix.** Increment `failureCounts` for boundary rejections too (keeping the per-phase clear semantics), or document explicitly that the lock covers handler failures only.

## F4 - Dry-run preview shares the live context (Low, latent)

**Evidence.** `invokeDryRun` clones `state` and `args` but forwards `context` unchanged (`dry-run.ts:37`). The dispatcher's context contains `gridWorld`, `rollupCache`, `db` and `runId` (`dispatcher.ts:1458-1474`; `tools/registry-types.ts:51-52`). Today no dry-run-domain handler reads those (only `get_grid_status` reads `gridWorld`, and its `observe` domain is not dry-runnable - `registry/grid.ts:138-142`).

**Impact.** No live defect; a future dry-run-domain handler that writes the grid or db would leak a "preview" into live state.

**Fix.** Hand previews a context without `db`/`runId` and with cloned grid/cache, or assert handler purity.
