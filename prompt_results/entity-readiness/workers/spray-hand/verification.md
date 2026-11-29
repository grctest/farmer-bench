# Verification — Spray hand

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

- Prior missing `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` concern — resolved (`scheduler/index.ts:179,185,373-377`). _[source-verified]_
- Prior 'wind/rain hard-gate always' wording — refined: strict mode now hard-blocks (`field-work.ts:218`). _[source-verified]_
- Prior blanket Night-recovery blocker — fixed for ordinary hands. _[source-verified]_

## Stale or absent citations checked

- `src/farmbench/engine/labor-management.ts` (American spelling) is absent; `src/farmbench/engine/labour-management.ts:22,514,717,776,792` is the single live hiring authority — kept as documentation drift, not deleted.
- Prior 'buildObservation omits ramp day' claim — fixed (`observe-views.ts:1143`).
- Committed reference artifacts are dated evidence only.

## Verdict basis

Technical support partially functional/strong; economic result not established. Source-only audit cannot claim dispatcher success.
