# Verification - seal-and-receipt farmer

## Environment

- Workspace: `/workspace/farmer-bench`
- Runtime: Bun 1.4.5 (Linux x64) - installed, so targeted probes were possible
  (the previous report had no Bun).
- No live model provider was used. No `bun test`, coverage, golden test,
  benchmark script or `check` chain was run.
- Docs read: non-test `lat.md` docs only - `provenance-integrity.md` (full),
  `persistence.md` (full), `marketing-channels.md#Elevator and freight`,
  `livestock-systems.md#Movement, processing, and reportables`,
  `season-workflows.md#Manifests and sealing`, plus root `README.md`. No
  `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/` docs were read.

## Source symbols inspected

| Prompt symbol | Current location |
|---|---|
| `stripPrivateArtifactFields` | `src/farmbench/runner/results.ts:794` |
| `assertPublicArtifactDisclosesNoSeed` | `src/farmbench/runner/results.ts:818` |
| `verifySealedRunResultRecord` | `src/farmbench/runner/results.ts:741` |
| `sealManifestContentHashes` | `src/farmbench/season/manifests.ts:106` |
| `verifyRunArchive` | `src/farmbench/persistence/archive.ts:252` |
| `elevatorSettlementTicketId` | `src/farmbench/engine/elevator.ts:1215` |
| `HERD_MOVEMENT_CAP` | `src/farmbench/engine/livestock-movements.ts:57` |

All seven symbols exist at the cited paths; no stale reference was found. The
settlement tool moved to `src/farmbench/tools/registry/logistics.ts:1406` and
the movement tool handler to
`src/farmbench/tools/registry/foundation.ts:1108`.

## Commands and probes used

```sh
bun --version

# Live play surface, fixed seed, capped prompt tool list
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 3 \
  --commands '["brief","call {\"name\":\"settle_elevator\",\"args\":{\"lotId\":\"L-1-ELEV\"}}","quit"]'

bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 \
  --commands '["call {\"name\":\"manage_livestock\",\"args\":{\"action\":\"movement\",\"herdId\":\"H-001\",\"head\":1}}", ... ,"quit"]'

bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 \
  --commands '["call {\"name\":\"get_livestock_movements\",\"args\":{}}","call {\"name\":\"get_livestock_movements\",\"args\":{\"herd_id\":\"H-001\"}}","quit"]'

FARMBENCH_DATA_DIR=<temp manifest dir> bun src/farmbench/cli.ts play --seed 1 \
  --max-tool-names 1 \
  --commands '["call {\"name\":\"get_season_manifest\",\"args\":{\"seasonId\":\"season-probe\"}}","quit"]'

# Scratch probes under /tmp/opencode (pure functions and temp dirs only)
bun /tmp/opencode/probe-hygiene.ts
bun /tmp/opencode/probe-archive-manifest.ts
bun /tmp/opencode/probe-movement-elevator.ts
bun /tmp/opencode/probe-standstill.ts
bun /tmp/opencode/probe-result-write.ts
bun /tmp/opencode/probe-schemas.ts
```

The scratch probes import from `/workspace/farmer-bench/src/farmbench/...`, write
only under `/tmp`, and never touch the repo.

## Verified

- `stripPrivateArtifactFields` drops exact-case private keys recursively and
  redacts provider-shaped tokens; `assertPublicArtifactDisclosesNoSeed` throws on
  a private key, on a known seed in an innocent field, and on a missing seed
  argument, but passes with an empty seed list.
- `verifySealedRunResultRecord` rejects a coherently edited score and a top-level
  `seed` field; it accepts edited `baseSeed`/`runNumber`.
- `readSeasonManifest` rejects an edited attempt without a new hash, rejects a
  new content hash with the old archive seal, but accepts a fully re-sealed edit
  (even with a clean archive) and ignores `archiveContentSeal`; it rejects a
  tampered archive.
- `verifyRunArchive`/`verifyRunArchiveManifest` return false for a changed byte,
  an added file, an edited root and a wrong run id, and true for a clean tree.
- `elevatorSettlementTicketId` is state-derived; replay by lot or echoed receipt
  returns `ALREADY_SETTLED` with unchanged state; the lot path ignores caller
  amounts; no-lot calls are `PREVIEW_ONLY`.
- `appendHerdMovement` keeps 256 rows and the earliest purchase row; 300
  certificates are issuable with 256 retained; pages clamp at 200.
- Live play: `settle_elevator` returns `UNKNOWN_LOT` for a fabricated lot;
  `manage_livestock action:movement` issues state-derived certificate ids;
  `get_season_manifest` returns attempt seeds.
- Tool callability does not depend on the capped prompt list (`--max-tool-names 1`
  still allowed other registered tools).

## Not verified

- A full elevator settlement of a genuinely hauled lot end-to-end (harvest,
  haul work order, elevator storage, settlement). Source-verified only; the
  replay guard was probed by direct invoke and the live tool was probed up to
  `UNKNOWN_LOT`.
- `verifyRunBundle` / `importRunBundle` / `exportRunBundle` at runtime
  (source-verified only; runtime not re-probed).
- A scored multi-year season or any AI-driven run (no live model provider; not
  needed for these claims).
- The production `archiveContentSeal` producer path: no caller supplies
  `archiveContentReader`, so it was exercised by constructing a manifest with a
  wrong seal rather than by a real season close.
- The full test suite, coverage, golden tests and the `check` chain (forbidden by
  the re-run brief).
