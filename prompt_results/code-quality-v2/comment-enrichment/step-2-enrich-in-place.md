# Step 2 — Enrich in place

Step 2 of the prompt: rewrite each flagged comment with Purpose (who reads it /
what decision), Owner (module/domain), and Sync (filenames, ordering, units,
authority, ranges). **All rewrites below are proposals only** — no source file
was edited. Exact before/after for every item is in
[findings-and-fixes.md](findings-and-fixes.md); this document explains the method
and the constraints that shaped the proposals.

## 2.1 Rule applied

For each flagged symbol the proposal:

- keeps the existing `// @lat:` line(s) immediately above, unchanged;
- replaces only the comment text, never the declaration or its value;
- writes Purpose as the consumer + the decision it enables;
- writes Owner as the module that defines the invariant;
- writes Sync as the concrete thing that must stay in step (another set, a
  filename, a unit, a frozen order, a hash prefix, a drop policy);
- never adds a comment that restates control flow (spec §5).

## 2.2 Worked examples (proposed, not applied)

### `CANONICAL_VERSION` — `core/canonical.ts:7-8`

Before:
```ts
/** Shared canonical version constant used across canonical calculations. */
export const CANONICAL_VERSION = 1;
```
After (proposed):
```ts
/**
 * Serialization-format version embedded in every canonical hash prefix.
 *
 * Purpose: namespaces digests so a format change cannot be mistaken for a
 * state change; `canonicalHash` prefixes `farmbench-canonical-json-vN\0`.
 * Owner: core/canonical.ts. Sync: bump only with a golden-hash review — every
 * committed hash, replay digest and evidence artifact is invalidated.
 */
export const CANONICAL_VERSION = 1;
```

### `EXPLOIT_BOT_IDS` — `validity/exploits.ts:142`

Before:
```ts
/** Every exploit bot named by */
export const EXPLOIT_BOT_IDS = [
```
After (proposed; keep both `@lat:` lines at `:140-141` verbatim):
```ts
/**
 * Full inventory of exploit bots the validity gate must exercise.
 *
 * Purpose: the enumerated coverage contract — assertExploitBotCoverage fails
 * when a published id has no spec, so a new bot cannot silently escape scoring.
 * Owner: validity/exploits.ts. Sync: keep in lockstep with EXPLOIT_BOT_SPECS and
 * the metamorphic/antagonistic plans; ids are agent-visible evidence labels.
 */
export const EXPLOIT_BOT_IDS = [
```

### `createStandardSystems` — `engine/systems.ts:156`

Before:
```ts
/** Builds the standard system set used by tool-driven and scripted runs. */
```
After (proposed):
```ts
/**
 * Builds the ordered tick system instances for standard and scripted runs.
 *
 * Purpose: the runtime counterpart of standardSystemNames; runTick checks the
 * built names against that contract so physics cannot drift between run modes.
 * Owner: engine/systems.ts. Sync: every conditional here must have a matching
 * conditional in standardSystemNames; never reorder or subset the assembly.
 */
```

## 2.3 What was deliberately **not** rewritten

- Comments that already carry intent (section 4 set, `CropId`, `standardSystemNames`,
  `assertStateInvariants`, the `finance-system.ts` module header) — rule 3 of the
  prompt ("leave it and move on").
- Templated type/interface comments such as "Structured X exchanged between Y
  callers" where the `@lat:` link already supplies the domain: priority 3 of the
  triage policy; adding filler there reduces signal.
- Calibrated catalog values, golden hashes and any code body — out of scope.
