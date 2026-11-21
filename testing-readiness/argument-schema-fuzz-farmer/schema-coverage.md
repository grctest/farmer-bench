# Schema coverage

**Verdict: partially guarded.** Every one of the 387 provider-visible tools exports a closed schema, and no tool is reduced to a literal `['action']` argument set — but 48 tools have no per-tool key entry, 10 have only `action`, and several handlers read keys that the generated schema cannot express.

## Intent

`lat.md/tool-domains.md#Schema fallbacks` says tools without hand-written schemas use "closed fallback schemas", that `ALL_TOOL_ARG_KEYS` / `TOOL_ARG_KEYS_BY_NAME` / `toolArgSchema` generate them, that entries "cover the handler argument surface of the high-traffic agent tools", and that `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` so tools recorded with the old `['action']` set "can still express species/head, inventory lot ids, quantity units, `site`, `hiveCount`, `focus`, `unit` and value-added ids". `lat.md/tool-domains.md#Registry groups` and `lat.md/tool-catalog.md` enumerate the domain groups. `agent-readiness/implementation-status.md#Wave A` records the schema-fallback remediation as FIXED; `agent-readiness-v2/README.md:19` repeats it.

## Reality (code-traced)

- `src/farmbench/tools/input-schema-fallbacks.ts:11-16` — `TOOL_ARG_KEYS_BY_NAME = raw.tools`, `ALL_TOOL_ARG_KEYS = raw.all` from `src/farmbench/tools/input-schema-fallbacks.json` (a single minified line, 175,191 bytes).
- `src/farmbench/tools/input-schema-fallbacks.ts:24-142` — `COMMON_TOOL_ARG_KEYS`: 117 keys; `:145-152` `fallbackArgKeysFor` unions `(TOOL_ARG_KEYS_BY_NAME[name] ?? ['action'])` with that set and sorts; `:154-169` `toolArgSchema` adds best-effort types (`_ids` → array, `Id`/`_id`/`id` → string, numeric suffix → number, `dry_run`/`action` special).
- `src/farmbench/tools/registry.ts:224-237` — `fallbackInputSchema` builds a closed (`additionalProperties:false`) provider-facing schema from `fallbackArgKeysFor`; `:349-395` `TOOL_REGISTRY` assigns it to every generated tool; `:524-584` `exportToolSchemas` projects it (plus `dry_run` injection for dry-run domains).
- `src/farmbench/tools/registry.ts:203-221` `validationSchemaFor`, `:284-293` `VALIDATION_ARG_KEYS`, `:320-344` `withRequiredArgs` build the **separate** dispatch schema (see `boundaries.md`).
- `src/farmbench/tools/registry.ts:458-461` `providerVisibleTools` filters only `placeholder === true`; `:503-508` `PLACEHOLDER_TOOL_NAMES` is empty in this tree — so all 387 registered tools are exported.

## Probe evidence (seed 1)

| Check | Result | Classification |
|---|---|---|
| `TOOL_REGISTRY.length` / `exportToolSchemas().length` / `providerVisibleTools().length` | 387 / 387 / 387; 0 placeholders | guarded |
| Hand-written vs generated schemas | 10 hand-written, 377 generated | guarded (both paths present) |
| Provider schema `additionalProperties === false` | 387 / 387 | guarded |
| Generated schema property count | min 116, max 269, avg 128.7 — the 116-key floor is the merged common set | partially guarded (bloat; see `discoverability.md`) |
| Tools with no entry in `TOOL_ARG_KEYS_BY_NAME` | 48 (e.g. `record_block_yield`, `harvest_perennial_block`, `harvest_perennial_block`, `get_climate`, `get_profit_levers`, `process_livestock`, `get_wildlife_status`) | partially guarded |
| Tools with per-tool entry exactly `['action']` | 10 (`get_automation_status`, `get_power_status`, `get_labour_compliance_status`, `get_org_chart`, `settle_energy_contracts`, `build_digester`, `settle_biogas_revenue`, `get_enterprise_status`, `get_postharvest_status`, `get_protected_structure_status`) | guarded for reads/status; needs confirmation for mutations |
| Provider schema vs handler keys (spot checks) | `record_block_yield` lacks `yieldScore` **and** `blockId` (116 props) though `src/farmbench/tools/registry/perennial-blocks.ts#record_block_yield:200` reads `yieldScore`; `harvest_perennial_block` lacks `blockId`; `mix_tmr` lacks `components`, `grainLotId`, `proteinLotId`, `mineralLotId`, `rationId`, `transitionDays` though `src/farmbench/tools/registry/inputs.ts:373-400` reads them | **partially guarded / unguarded for those keys** |
| `get_profit_levers {}` / `get_perennial_status {}` / `record_block_yield {}` | `OK` — actions/reads work with no args, but the arg needed to make `record_block_yield` meaningful cannot be expressed natively | needs runtime confirmation of native caller behavior; code-traced gap |

`record_block_yield` is the sharpest case: `numberArg(input, 'yieldScore', Number.NaN)` at `src/farmbench/tools/registry/perennial-blocks.ts#record_block_yield:200` silently defaults to `NaN` when the key is absent, and the generated provider schema does not advertise the key. A native tool caller following `exportToolSchemas` cannot supply it; a direct dispatcher caller can (dispatch validation is permissive for this tool). This matches `agent-readiness-v2/perennial-orchard-vineyard-farmer/stage-4-yield-path.md:28` ("Fallback schema gap on the new tool, NEW N-03"), which is **still present**.

The 10 `action`-only tools are mostly read/status tools; `settle_energy_contracts`, `build_digester`, `settle_biogas_revenue` are mutations but their advertised 116-key generic surface covers the ids they use (`siteId`, `herdId`, `contractId`). No `['action']`-only provider schema was found.

## Cross-relevance

- `agent-readiness/implementation-status.md:113-116` and `agent-readiness-v2/README.md:19` mark schema fallbacks FIXED for *reachability*; this audit agrees that the reachability goal holds but shows per-tool coverage is incomplete (`record_block_yield`, `mix_tmr`) and the provider schema is oversized.
- `agent-readiness-v2/crops-only-farmer/stage-1-orientation.md:23` (F-17, broad generated schemas) is **still open** and now measures 116–269 properties, up from its ~100–130.
- `agent-readiness-v2/cow-farmer/stage-2-acquisition.md:17-18` records `mix_tmr` keys not fully advertised; confirmed here.
- Sibling `testing-readiness/adversarial-exploit-farmer/schema-and-aliases.md:23` counted 385 tools/375 generated; the current tree has 387/377 — the finding is unchanged, the counts drifted.
