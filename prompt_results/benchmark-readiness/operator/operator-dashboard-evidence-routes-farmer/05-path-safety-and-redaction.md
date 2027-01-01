# Stage 5 — Path safety and redaction

## Documented contract

`lat.md/operator-dashboard.md#Path safety and redaction` says `encodeRunRef`/`decodeRunRef` carry run identities as base64url JSON and reject separators, dot segments, control characters, empty and overlong values; `assertContained` rejects paths outside a root; `resolveRunDirectory` canonicalizes an identity through `runDirectoryPath` and re-checks containment; `configView` exposes only configured flags/masks/sources and never key values; manifest/score/season/leaderboard/provenance projections drop seeds.

## What works

- `src/_elysia/app/src/run-ref.ts#isValidSegment`, `assertRunIdentity`, `encodeRunRef`, `decodeRunRef`, `assertContained` enforce length (`128`/`1024`), trim, `.`/`..`, `/`, `\` and control characters.
- `src/_elysia/app/src/paths.ts#resolveRunDirectory` calls `runDirectoryPath(dataDir, assertRunIdentity(identity))` then `assertContained`; `listRunIdentities`/`listSeasonIds` only accept `~`-prefixed directory names that decode to valid segments and resolve back to the exact same directory.
- `src/_elysia/app/src/redact.ts#configView` projects only booleans/masks/sources; `provenanceView` uses a fixed allowlist of 17 fields; `leaderboardView`/`seasonAttemptView`/`manifestView` drop seeds/archive paths.
- Probe (`/tmp/operator-probe.ts`): `encodeRunRef` rejected `provider:"../x"`, `modelKey:"a/b"`, `runId:".."`; `assertContained('/tmp/root','/tmp/root/../outside')` threw `path resolves outside the data directory`.
- Probe through real `createServerApp`: `GET /api/runs/..%2Fescape` returned `400 BAD_REQUEST`; `/api/config` with a stored key rendered `****3456` and did not contain the key.

## Broken or missing

- **Medium — `/api/compare` leaks both seeds.** `lat.md/operator-dashboard.md#Read-only evidence routes` explicitly says `/api/compare` returns “NAV/cash series plus a seed-commitment match boolean without exposing either seed”. But `src/_elysia/app/src/routes/runs.ts#loadCompareSide` puts `run.meta.seed` into `header.seed`, and `CompareRunHeader` (`src/_elysia/app/src/protocol.ts`) exposes `seed?: string`. `GET /api/compare?left=…&right=…` therefore returns both raw seeds under `data.left.seed` / `data.right.seed`.
- **Low — order-dependent import cycle in `redact.ts`.** Importing `src/redact.ts` as the entry module fails with `ReferenceError: Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before initialization` (stack points at `src/farmbench/engine/animal-enterprises.ts:80`). Loading `benchmark.ts` first masks it, and `createServerApp` boots, so this is latent but fragile.
- Note: `runListItem` and the protocol intentionally include base `seed` on the runs list/detail; this is covered by `tests/redact.test.ts` and is not treated as a leak (base seeds are public commitments). The docs’ “projections drop seeds” statement refers to manifest/score/season/leaderboard/provenance.

## Fix

- Remove `seed` from the `/api/compare` response (or omit `seed` from `CompareRunHeader` entirely) and compute `sameSeed` from a server-side commitment/digest comparison. Update `protocol.ts#CompareRunHeader` and any web response typing.
- Break the `animal-enterprises.ts` ↔ `livestock-husbandry.ts` cycle (move `WOOL_LB_PER_SHEEP_SHEARING` or the shared constant to a cycle-free module) so module import order cannot produce a TDZ.
