# Findings and fixes — feed-hazard-auditor-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### F3

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Quarantine/hold/dispose is implemented (`tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup:1185`, action parsed via `feedSafetyAction`) but `manage_livestock`'s exported key set in `tools/input-schema-fallbacks.ts` has 0 `feedSafetyAction` occurrences, and the tool description (`tools/livestock/livestock.ts:90`) still omits `manage_feed_safety`. Only permissive dispatch validation keeps the sub-action callable by a schema-driven client.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Add `feedSafetyAction`, `inventoryLotId` and `lotId` to the `manage_livestock` schema key set in `tools/input-schema-fallbacks.ts` and document the sub-action in `tools/livestock/livestock.ts:90`; keep action-scoped `CONDITIONAL_REQUIRED_TOOL_ARGS`.

**Positive regression (proposed).** Provider-exported schema shows a `feedSafetyAction` enum (sample/hold/release/dispose) and a hold call validates cleanly.

**Negative regression (proposed).** A generated-schema-only client rejects `feedSafetyAction` as unknown — current provider view.

### F4

**Severity:** Low · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `FEED_HAZARD_LOT` notice (`engine/livestock-depth.ts:108,132-140`) has no dedicated alert projection (no `FEED_HAZARD` code in `engine/observe*.ts`), and `feedHazardLotNotice` builds its id via `uniqueNoticeId(..., [])` (`:132-135`), relying solely on the tick's `alreadyPosted` flag for dedup.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Pass the live notices array to `uniqueNoticeId` and project hazard notices into `engine/observe-alerts.ts` with `enablingTool:'manage_livestock action=manage_feed_safety'`.

**Positive regression (proposed).** A hazard night surfaces a named alert with a hold/replace remedy and two same-day checks get distinct notice ids.

**Negative regression (proposed).** Two same-day hazard checks currently rely solely on `alreadyPosted`; no alert names the hold tool.

Severity tally (open): Medium 1, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- **F1 (High) — RESOLVED.** The advertised refusal path is now live: `manageLivestock` evaluates `feedSafetyAssay(lot)` and `assessFeedHazard`, and returns `PRECONDITION_FAILED` with `rejectionCode:'FEED_HAZARD_REFUSED'`, `hazard`, `assay` and `enablingTool:'manage_livestock action=manage_feed_safety'` with unchanged state when `assayRisk==='moldy'` or `hazard.code==='COPPER_TOXICITY'` unless `all
- **F2 (High) — RESOLVED.** Feed-time `moldRisk` is no longer a caller-only label: it is derived from `feedSafetyAssay(lot)` (`assayRisk`) and combined as the maximum of assay and caller risk (`registry-livestock.ts:528-544`). A caller can no longer label a contaminated lot `'none'` to escape the health penalty or dairy dump; they can only self-inflict an escalation on a clean lot. The prior 'call

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — feed-hazard auditor farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding (current source) | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| F3 | Medium | OPEN (source-verified) | Quarantine/hold/dispose is implemented (`tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup:1185`, action parsed via `feedSafetyAction`) but `manage_livestock`'s exported key set in `tools/input-schema-fallbacks.ts` has 0 `feedSafetyAction` occurrences, and the tool description (`tools/livestock/livestock.ts:90`) still omits `manage_feed_safety`. Only permissive dispatch validation keeps the sub-action callable by a schema-driven client. | Add `feedSafetyAction`, `inventoryLotId` and `lotId` to the `manage_livestock` schema key set in `tools/input-schema-fallbacks.ts` and document the sub-action in `tools/livestock/livestock.ts:90`; keep action-scoped `CONDITIONAL_REQUIRED_TOOL_ARGS`. | Provider-exported schema shows a `feedSafetyAction` enum (sample/hold/release/dispose) and a hold call validates cleanly. | A generated-schema-only client rejects `feedSafetyAction` as unknown — current provider view. |
| F4 | Low | OPEN (source-verified) | `FEED_HAZARD_LOT` notice (`engine/livestock-depth.ts:108,132-140`) has no dedicated alert projection (no `FEED_HAZARD` code in `engine/observe*.ts`), and `feedHazardLotNotice` builds its id via `uniqueNoticeId(..., [])` (`:132-135`), relying solely on the tick's `alreadyPosted` flag for dedup. | Pass the live notices array to `uniqueNoticeId` and project hazard notices into `engine/observe-alerts.ts` with `enablingTool:'manage_livestock action=manage_feed_safety'`. | A hazard night surfaces a named alert with a hold/replace remedy and two same-day checks get distinct notice ids. | Two same-day hazard checks currently rely solely on `alreadyPosted`; no alert names the hold tool. |

## Now-fixed / resolved since the 2026-11-28 snapshot
- **F1 (High) — RESOLVED.** The advertised refusal path is now live: `manageLivestock` evaluates `feedSafetyAssay(lot)` and `assessFeedHazard`, and returns `PRECONDITION_FAILED` with `rejectionCode:'FEED_HAZARD_REFUSED'`, `hazard`, `assay` and `enablingTool:'manage_livestock action=manage_feed_safety'` with unchanged state when `assayRisk==='moldy'` or `hazard.code==='COPPER_TOXICITY'` unless `allowHazard===true` (`tools/livestock/registry-livestock.ts:528-570`). The prior 'always debits / no refusal' claim no longer reproduces. Caveat: the refusal trigger is limited to moldy/copper; abrupt-switch and cross-species hazards still post penalties rather than refusing. **Evidence: source-verified** against `b170effb`; runtime not re-probed.
- **F2 (High) — RESOLVED.** Feed-time `moldRisk` is no longer a caller-only label: it is derived from `feedSafetyAssay(lot)` (`assayRisk`) and combined as the maximum of assay and caller risk (`registry-livestock.ts:528-544`). A caller can no longer label a contaminated lot `'none'` to escape the health penalty or dairy dump; they can only self-inflict an escalation on a clean lot. The prior 'caller label escapes the penalty' claim no longer reproduces. **Evidence: source-verified** against `b170effb`; runtime not re-probed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.
