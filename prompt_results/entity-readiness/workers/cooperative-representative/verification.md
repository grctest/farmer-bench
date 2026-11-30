# Verification — Cooperative representative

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

- Prior 'no co-op equity in NAV' claim — resolved: `scoring.ts:176` includes `coopEquityValueCents`. _[source-verified]_
- Prior 'no capital-call consequence' claim — resolved: `coop-system.ts:198-243` posts default debt and equity write-down. _[source-verified]_
- Prior 'co-op and competitor conflated' claim — resolved: `COOP_NEIGHBOUR_ID` vs separate competitor catalog. _[source-verified]_

## Stale or absent citations checked

- `src/farmbench/engine/labor-management.ts` (American spelling) is absent; `src/farmbench/engine/labour-management.ts:22,514,717,776,792` is the single live hiring authority — kept as documentation drift, not deleted.
- Community description 'relationships do not affect NAV' — stale; `scoring.ts:400-422` prices standing (NB-03).
- Committed reference artifacts are dated evidence only.

## Verdict basis

Technical support partially functional/strong; economic result not established without an authorized seeded run.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/community.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/coop.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/negotiation.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/tools/registry/community.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 4 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
