# Verification — Milker

## Method

Source-first re-run: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → `buildObservation` → ledger/scoring → `assertStateInvariants`. Every named helper was checked for a live caller. Design intent came from direct reads of non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`; `plans/` and `deferred/` were not used for current status.

## Evidence classes

- **source-verified** — claim traced to a current `file:symbol/line` in `src/`.
- **committed-artifact** — dated published artifact; not proof of today's runtime behavior.
- **runtime-probed** — none; no fixed-seed public-dispatcher probe was authorized.
- **source-only** — gap established from source; no runtime success claimed.
- **historical** — prior claim retained only to mark it stale/resolved.

## Probe configuration

Seed / ruleset / opening scenario / horizon: **not applicable** (no runtime evidence used). No `bun test`, full check chain or live model provider was run.

## Now-fixed / resolved items verified against current source

- Prior missing `SPECIALTY_FOR_OPERATION.milking='milker'` concern — now present (`scheduler/index.ts:254`). _[source-verified]_
- Prior 'buildObservation omits onboarding ramp' claim — fixed: `readiness.crew[].rampDaysRemaining` published (`observe-views.ts:1143`). _[source-verified]_
- Prior 'any booked order hours suppress Night recovery' claim — partially fixed: `orderHours=0` at Night. _[source-verified]_

## Stale or absent citations checked

- `src/farmbench/engine/labor-management.ts` (American spelling) is absent; `src/farmbench/engine/labour-management.ts:22,514,717,776,792` is the single live hiring authority — kept as documentation drift, not deleted.
- Prior union-of-all-bands wage claim: stale; pay is per hired role band via `settleWorkerPay`.
- Committed reference NAV artifacts are dated evidence, not proof of today's source.

## Verdict basis

Technical support is partially functional/strong; economic result is not established because no authorized fixed-seed run exists. A source-only audit establishes defects and doc drift but cannot claim dispatcher success.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/community.ts`, `src/farmbench/engine/crew-morale.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/labor.ts`, `src/farmbench/engine/labour-management.ts`, `src/farmbench/engine/labour-ramp.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/task-assignments.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/worker-performance.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/tools/registry/labor-payroll.ts`, `src/farmbench/tools/registry/labor-performance.ts`, `src/farmbench/tools/registry/labor.ts`, `src/farmbench/tools/registry/workforce.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 5 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
