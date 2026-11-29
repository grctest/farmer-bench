# Verification — Machine operator specialty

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

- MO-04 'cold-start/lay-up/trafficability applied only at execution' — RESOLVED: `scheduler/machine-capability.ts:100-282` is a shared pre-bind/activation gate returning `COLD_START_REFUSED`, `MACHINE_LAID_UP`, `FUEL_EMPTY`, `DUE_SERVICE`, `MACHINE_OUT_OF_SERVICE` with enabling tools; trafficability gated at creation/dispatch (`registry-work-order-planting.ts:664`, `scheduler/index.ts:832`). _[source-verified]_
- Prior missing combine setting-window consumers — resolved: `machinery.ts:1352-1397` with persisted loss. _[source-verified]_
- Prior blanket Night-recovery blocker — fixed for ordinary hands. _[source-verified]_

## Stale or absent citations checked

- `src/farmbench/engine/labor-management.ts` (American spelling) is absent; `src/farmbench/engine/labour-management.ts:22,514,717,776,792` is the single live hiring authority — kept as documentation drift, not deleted.
- Prior 'all machine gates advisory' claim — stale; see resolved MO-04 above.
- Committed reference artifacts are dated evidence only.

## Verdict basis

Technical support partially functional/strong with pre-bind gates now verified; economic result not established without an authorized seeded run.
