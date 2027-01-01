# 6. Docs reference parity

## Contract
`docs/reference/tools.json` (and any generated docs) match the live registry/tool contracts, or drift is detected (`lat.md/tool-catalog.md`, `lat.md/testing.md`).

## Evidence
- Generator: `scripts/docs_tools.ts` (`bun run docs:tools`) writes `docs/reference/tools/` and `docs/reference/tools.json`. There is no `--check` branch.
- `package.json` `check` runs `catalog`, `api:check`, `api:barrels`, `reference:check` (scripted-year), etc., but **no** docs-tools check.
- Probe: `docs/reference/tools.json` declares `toolCount: 531`; live registry has 538 tools. Documented names not in the registry: `list_sensors`, `get_strip_trials`, `set_marketing_plan`, `negotiate_lease`. Registry tools missing from docs: the 11 names in stage 5.

## What works
- The generator emits one schema per registered tool and is deterministic.

## Gaps
- **P0/P1**: the reference docs are stale (531 vs 538, 4 phantom docs tools, 11 undocumented registry tools) and nothing catches it because there is no check.
- `docs:tools` rewrites files in place with no dry-run/check mode.

## Fix
- Add `scripts/docs_tools.ts --check` that regenerates into memory (or a temp dir) and diffs against `docs/reference/tools.json` + shards, exit 1 on mismatch; wire it into `bun run check` as `docs:tools:check`.
- Regenerate `docs/reference/tools.json` and shards after the registry references above are settled.

