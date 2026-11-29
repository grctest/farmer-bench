# Verification — Landlord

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

- LD-02 ('no named landlord ID') — RESOLVED: `landlord-hansen` is catalogued (`landlords.json`) and stamped as `lease.landlordId` (`scenario.ts:375`). The prompt premise is stale. _[source-verified]_
- Prior 'landlord not in NAV' claim — resolved: `scoring.ts:426-428` prices `landlordReputationKey` standing. _[source-verified]_
- Prior 'no negotiation tools' claim — resolved: `open_negotiation`/`get_negotiation_status`/`negotiate_lease`/`decide_rent_renegotiation` are exposed. _[source-verified]_

## Stale or absent citations checked

- `src/farmbench/engine/labor-management.ts` (American spelling) is absent; `src/farmbench/engine/labour-management.ts:22,514,717,776,792` is the single live hiring authority — kept as documentation drift, not deleted.
- Prompt's 'no named landlord ID' premise — stale; kept as resolved LD-02, not a defect.
- Committed reference artifacts are dated evidence only.

## Verdict basis

Technical support partially functional; economic result not established without an authorized seeded run. The named-lessor gap is resolved but the negotiation read path still diverges.
