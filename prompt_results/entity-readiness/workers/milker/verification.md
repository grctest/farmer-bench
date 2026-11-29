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
