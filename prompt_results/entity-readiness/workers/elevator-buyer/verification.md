# Verification — Elevator buyer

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

- Prior 'no named buyer contact key' claim — RESOLVED at key level: `COUNTERPARTY.elevatorStaff='elevator-staff'` with `buyer_contact_id` on spot_elevator and one standing authority (`buyer-standing.ts`). The remaining gap is the missing catalog row (EL-01). _[source-verified]_
- Prior 'no buyer-standing price effect' claim — resolved: `buyer-standing.ts#getBuyerStanding` is consumed by every priced outlet. _[source-verified]_
- Prior 'no replay guard' claim — resolved: `ALREADY_SETTLED` + duplicate-ticket invariant. _[source-verified]_

## Stale or absent citations checked

- `src/farmbench/engine/labor-management.ts` (American spelling) is absent; `src/farmbench/engine/labour-management.ts:22,514,717,776,792` is the single live hiring authority — kept as documentation drift, not deleted.
- Prompt's 'no named buyer person ID' premise — still true at catalog level; retained as EL-01, not removed.
- Committed reference artifacts are dated evidence only.

## Verdict basis

Technical support partially functional/strong; economic result not established without an authorized seeded run. The buyer key is now named but the catalogued person remains absent.
