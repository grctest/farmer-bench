# Findings and fixes — zone commit (re-run)

Verdict **READY-WITH-GAPS**: exactly-once composition is live, observable and correct. Four
low-severity hardening/observability gaps remain; none blocks the loop. No Critical or High or
Medium findings in this checkout. The prompt's suspected seam (double idempotency stamp; partially
applied coverage) is **not present** — see "Suspected seam check" below.

Severity counts: **Critical 0 · High 0 · Medium 0 · Low 4**.

## F1 [Low] — Incomplete-zone guards throw `TypeError` (defensive; no tool caller)

- **Where / live-caller chain:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`
  throws at `:63–65`; `src/farmbench/engine/scheduler/work-orders.ts#commitZone` throws at
  `:1384–1386`. `src/farmbench/tools/tool-codes.ts#classifyToolError` (`:1017–1030`) maps an
  escaping `TypeError` to `HARNESS_ERROR` (`harness: true`). **But** a grep of
  `src/farmbench/tools/**` finds no tool that calls `commitZone`, `applyZoneCompletion` or
  `isZoneComplete`; the only callers are engine-internal (`scheduler/index.ts:1147, 1154`), and
  `scheduler/index.ts:1140` offers only `newlyCompletedZones` (fully applied zones). So the guard
  is unreachable from the agent-facing tool surface on the live path.
- **Why it matters:** defensive hardening only — if a direct/tool caller is introduced later, an
  agent-visible refusal would be scored as a harness fault rather than a domain rejection.
- **Exact fix:** in both guards, replace `throw new TypeError('cannot commit incomplete zone …')`
  with `throw new FarmBenchError('VALIDATION_ERROR', 'cannot commit incomplete zone', { zoneId, progressPct })`.
  No behavior change on the current live path. Add a boundary test only if a zone-commit tool is
  added.
- **Evidence:** source-verified (`zone-commit.ts:63–65`, `work-orders.ts:1384–1386`,
  `tool-codes.ts:1017–1030`, `scheduler/index.ts:1140,1147,1154`; tools grep = 0 callers).

## F2 [Low] — Live path invokes the idempotency stamp twice

- **Where / live-caller chain:** `zone-commit.ts:83` returns `order: commitZone(order, zoneId)`;
  `scheduler/index.ts:1154` ignores `result.order` and calls `commitZone(committed, zoneId)` again.
  `commitZone` is idempotent (`work-orders.ts:1380–1392`, identical reference at `:1387`), so
  `committedZones` contains each zone exactly once today, and the field multiplier is applied once
  (`applyProportionalFieldEffect` reads `committedZones.length` before the second stamp).
- **Why it matters:** latent double-apply if `commitZone` ever gains a side effect; also a latent
  mismatch if `result.order` ever diverges from the separate `commitZone` result.
- **Exact fix:** at `scheduler/index.ts:1154`, replace
  `committed = commitZone(committed, zoneId);` with `committed = result.order;` and keep
  `committedZones += 1;`.
- **Evidence:** source-verified caller chain `scheduler/index.ts:1147 → applyZoneCompletion →
  zone-commit.ts:83` and `:1154 → commitZone`.

## F3 [Low] — `zoneFactor` has no external consumer / no pre-commit composition preview

- **Where / live-caller chain:** `zone-commit.ts#zoneFactor` (`:34–37`) is called only from inside
  `applyProportionalFieldEffect` (`:122,124,127,145,162,172,182`), reached live via
  `scheduler/index.ts:1147 → applyZoneCompletion (:74)`. It is **not** a dead helper — it has live
  internal callers (correcting the prior "no caller" claim) — but it is exported with no consumer
  in the observe/tool layer, so the agent cannot preview a zone's post-commit multiplier.
- **Why it matters:** the agent cannot verify composition before spending hours; observability
  convenience only (post-commit scalars are observable via `get_observation`, stage 1).
- **Exact fix:** add a read-only `previewZoneCommit(order, zoneId)` in `engine/realism/zone-observation.ts`
  (or the observe/tool layer) that imports `zoneFactor` and the headland normalization and returns
  field-scalar before/after values without writing; register it as an enabling tool on zoned
  work-order alerts. Alternatively un-export `zoneFactor` if no preview is wanted.
- **Evidence:** source-verified grep of all `zoneFactor` call sites in `src/`.

## F4 [Low] — Rollup invalidation is wholesale rather than scoped

- **Where / live-caller chain:** `scheduler/index.ts:1182` calls
  `spatial/parallel/rollup-cache.ts#notifyZoneCommits(committedZones)` with a count;
  `rollup-cache.ts:210–214` early-returns at `<= 0` and otherwise marks **every** live rollup cache
  dirty with reason `zone-commits:<count>`. Memo-only (no state/hash change).
- **Why it matters:** correct but wasteful; the reason string drops the committed zone ids.
- **Exact fix:** change the signature to `notifyZoneCommits({ fieldId?: string; zoneIds: readonly string[] })`
  and have `markRollupDirty` invalidate only affected scopes, retaining the wholesale bump as a
  fallback for `world-*` caches; update the single caller at `scheduler/index.ts:1182`.
- **Evidence:** source-verified (`rollup-cache.ts:210–214`, `scheduler/index.ts:1182`).

## Suspected seam check (prompt §4)

- **"stamp idempotency twice":** NOT present as a multiplier effect. `commitZone` is invoked twice
  per zone (F2) but is idempotent, so the commit bit and the field factor are each applied once;
  the legacy whole-field path is skipped on zoned C-owned orders (`scheduler/index.ts:2588–2594`).
- **"leave coverage partially applied":** NOT present. `isZoneComplete` requires
  `zoneProgress >= 100` (`work-orders.ts:1352–1354`), which `advanceWorkOrder` only reaches after
  `fill = min(zoneRemaining, remainingAcres)` fully works the zone (`:1199–1211`), and the live
  caller offers only `newlyCompletedZones` (`scheduler/index.ts:1140`).
- A repeated completion returns the identical state reference with a `null` event
  (`zone-commit.ts:66–68`); committed tests assert this
  (`tests/unit/engine/work-orders-zones.test.ts:191–208, 320–332`).

## Resolved since prior audit

The prior report in this folder (treated as a historical lead only) listed F1–F4. **None has been
resolved in this checkout** — each was re-verified as still present at the cited symbols:

| Prior id | Prior severity | Current status | Note |
|---|---|---|---|
| F1 incomplete-zone `TypeError` | Medium | **Open, re-rated Low** | Guards unchanged, but re-traced: no tool calls these functions; only engine-internal callers gated by `newlyCompletedZones`. Re-rated from Medium (agent-visible harness fault) to Low (defensive hardening), with corrected mechanism. |
| F2 double `commitZone` | Low | **Open** | `scheduler/index.ts:1154` still calls `commitZone` after `applyZoneCompletion` returns a committed order. Still idempotent. |
| F3 `zoneFactor` "no caller" | Low | **Open, re-characterized** | Still only internal callers — but it *is* live (called from `applyProportionalFieldEffect`), so it is not a dead helper; the residual issue is the missing preview/external consumer. |
| F4 coarse rollup invalidation | Low | **Open** | `notifyZoneCommits(committedZoneCount)` still drops all live caches. |

No new Critical/High/Medium findings were introduced by the fixes (no fixes were applied). The
"Verified working" items from the prior report (idempotent re-commit, composition incl. headland,
integral/lime final-zone behavior) were independently re-confirmed from current source in stages
2–6.

## Evidence policy

All findings cite `file#symbol` pairs with their live-caller chains. No tests, dispatcher probes or
live model provider were run (operator constraint); runtime claims are static/source-verified, and
committed test files were read only. See the README's evidence-label legend.
