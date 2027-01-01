# Tool-contract and manifest-drift probe — audit report

Lens: the public API manifest, barrel export sets and tool-envelope contracts are pinned so an added, renamed or removed public symbol or tool contract is caught before publication.

## Documents

| Stage | Document |
| --- | --- |
| 1. Manifest pin | [01-manifest-pin.md](01-manifest-pin.md) |
| 2. Check command | [02-check-command.md](02-check-command.md) |
| 3. Barrel sets | [03-barrel-sets.md](03-barrel-sets.md) |
| 4. Tool envelopes | [04-tool-envelopes.md](04-tool-envelopes.md) |
| 5. Tool registry parity | [05-tool-registry-parity.md](05-tool-registry-parity.md) |
| 6. Docs reference parity | [06-docs-reference-parity.md](06-docs-reference-parity.md) |
| 7. Version pins | [07-version-pins.md](07-version-pins.md) |
| 8. Settings resolution | [08-settings-resolution.md](08-settings-resolution.md) |
| 9. Logging/metadata | [09-logging-metadata.md](09-logging-metadata.md) |
| 10. Evidence | [10-evidence.md](10-evidence.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The pin is live and green, and the tool contract surface is now enforced. `bun run api:check` matches 1122 exports after regenerating `src/farmbench/api-manifest.json`. `bun run api:barrels` also verifies each `ops-*` facet individually. `bun run tools:parity` asserts schema/registry parity (539 registered tools, 547 provider schemas including 8 resolvable aliases), `bun run docs:tools:check` enforces the regenerated 539-tool reference docs and is wired into `bun run check`, and the registry-first import-order TDZ crash is fixed by moving `WOOL_LB_PER_SHEEP_SHEARING` to the leaf `livestock-constants.ts` module. All six findings are implemented and verified.

## Note on write scope

The original audit was read-only and modified nothing. The follow-up implementation pass (see "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md)) updated the API manifest pin, regenerated `docs/reference/tools*`, added the `scripts/check-tool-parity.ts` and `docs:tools --check` gates, and fixed the import-order TDZ; no unrelated source was changed.

## Implementation status

All findings F1–F6 are implemented and verified; see the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md) for the exact commands, exit codes and evidence.

## Method

- Read `lat.md/public-api.md`, `lat.md/api-barrels.md`, `lat.md/tool-catalog.md#Provider schema surface`, `lat.md/tool-plumbing.md#Result codes`, `lat.md/testing.md#Architecture and size gates`, root `README.md`.
- Ran `bun run api:check`, `bun run api:barrels`, `bun run catalog check`, `bun run smoke --seed 1`, and in-process import/registry parity probes.

