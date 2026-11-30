# Verification — Neighbour farmer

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

- NF-01 (elevator-slot contention) — RESOLVED: unified queue in `elevator.ts:1211-1240` with public logistics tool. _[source-verified]_
- NF-02 (standing terms) — RESOLVED: `communityTermsMultiplier` published as `termsMultiplier` and applied by `trade_with_neighbour`. _[source-verified]_
- Prior 'NPC farms do not contend for slots' claim — partially fixed with unified arena queue; standing priority still absent by design. _[source-verified]_

## Stale or absent citations checked

- Prior abstract-only neighbour reputation claim — stale: dynamic `neighbour:<id>` keys are published.
- Committed reference artifacts are dated evidence only.

## Verdict basis

Technical support partially functional/strong; economic result not established without an authorized seeded run.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/community.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/negotiation.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/tools/registry/community.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 2 prior finding(s) resolved, 3 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
