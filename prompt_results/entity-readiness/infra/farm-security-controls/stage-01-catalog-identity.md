# Stage 1 — Catalog identity

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Control catalog | `SECURITY_CONTROLS` has exactly four entries: lighting 180,000c (0.2, powered), alarm 260,000c (0.28, powered), lock 45,000c (0.12), GPS tracker 120,000c (0.22); each 365-day persistence | `src/farmbench/engine/farm-security.ts:21-51` | source-verified |
| Closed id set | `SecurityControlId = keyof typeof SECURITY_CONTROLS`; `isSecurityControlId` uses `Object.hasOwn` | `src/farmbench/engine/farm-security.ts:53-54`, `:108-111` | source-verified |
| Caller-declared control rejected | the install tool validates the id and returns `UNKNOWN_PRODUCT` | `src/farmbench/tools/registry/farm-security.ts:28-34` | source-verified |
| Record caps | `MAX_SECURITY_CONTROLS = 12`, `MAX_SECURITY_ALARMS = 12` | `src/farmbench/engine/farm-security.ts:56-60` | source-verified |
| Invariant | `assertSecurityState` bounds both collections, unique ids, known control ids, non-empty sites, condition 0–100, day 1–365, boolean investigated | `src/farmbench/engine/state/invariants-extra.ts:1719-1756`; hub `src/farmbench/engine/state/invariants.ts:151` | source-verified |
| Tool family | one registry entry each for install, patrol, alarm raise, alarm investigate and status; no placeholder | `src/farmbench/tools/registry/farm-security.ts:18-139` | source-verified |
| Provider schema | generated fallback includes `siteId`, `controlId`, `alarmId` for the relevant tools | `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME` via `raw.tools`) | source-verified |

## Trace

`farmSecurityToolEntries` registers the five `operations`-domain tools (orders 96.1–96.5). The catalog is the only control authority: the handler rejects any string that is not a published id, and the engine repeats the guard. No caller price, coverage or persistence is accepted.
