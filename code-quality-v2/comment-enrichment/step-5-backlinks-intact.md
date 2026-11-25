# Step 5 — Backlinks intact

Step 5 of the prompt: keep every `// @lat:` line adjacent to its enriched
comment and pointing at the same section.

## 5.1 Result: section-4 backlinks preserved

Every prior Priority-1 enrichment was checked in the current tree:

| Source | `@lat:` lines | Enriched comment directly below? |
|---|---|---|
| `core/money.ts` | `:4` `[[core-primitives#Core primitives#Money and rounding]]` | Yes — `:5-13` |
| `core/calendar.ts` | `:1` `[[core-primitives#Core primitives#Calendar]]` (also `:87` for `absoluteRunDay`) | Yes — `:3-11` |
| `engine/tick.ts` | `:13-14` (Comparability contracts; Tick ordering) | Yes — `:15-25` |
| `engine/finance-system.ts` | `:73-74` (Hash order; Night settlement) | Yes — `:75-85` |
| `engine/run-config.ts` | `:44-45` (Rulesets and comparability; Realism behind data presence) | Yes — `:46-53` |
| `engine/observe.ts` | `:1167` (Hash order) | Yes — `:1168-1178` |
| `tools/tool-codes.ts` | `:20-21` (Tool result codes; Result codes) | Yes — `:22-30` |
| `core/errors.ts` | `:1` (Error taxonomy) | Yes — module JSDoc `:2-13` + symbol `//` block `:14-17` |
| `core/units.ts` | `:5` (Units) | Yes — module JSDoc `:6-12` |

No `@lat:` line was moved, retargeted or deleted by the prior fixes.

## 5.2 Target resolution (direct grep fallback)

The lat MCP tooling is non-functional in this environment (see
[validation-evidence.md](validation-evidence.md)), so backlink targets were
resolved by direct heading grep. All section-4 targets exist:

```
lat.md/core-primitives.md:13:## Money and rounding
lat.md/core-primitives.md:19:## Units
lat.md/core-primitives.md:25:## Calendar
lat.md/design-decisions.md:13:## Comparability contracts
lat.md/design-decisions.md:25:## Hash order
lat.md/design-decisions.md:31:## Realism behind data presence
lat.md/design-decisions.md:37:## Evidence over claims
lat.md/design-decisions.md:43:## Gameability resistance
lat.md/design-decisions.md:49:## Resource discipline
lat.md/error-model.md:13:## Tool result codes
lat.md/finance.md:13:## Night settlement
lat.md/architecture.md:15:## Run lifecycle
lat.md/architecture.md:21:## Rulesets and comparability
lat.md/simulation.md:13:## Tick ordering
```

Additional backlinks checked in this audit also resolve:

- `exploits.ts:140-141` → `design-decisions.md:43` and `lat.md/validity.md`
  "Exploits, metamorphic, and counterfactual" (target verified by section file).
- `lod.ts:36` → `design-decisions.md:49` Resource discipline.
- `methodology.ts:105-106` → `design-decisions.md:37` and `validity-evidence.md`.

## 5.3 Newly observed backlink-adjacency issue (Low)

`core/calendar.ts:1-11` now stacks two JSDoc blocks: `:1` `@lat:`, `:2`
`/** Provides the fixed crop-year calendar… */` (the original module doc), then
`:3-11` the enriched `DAYS_PER_CROP_YEAR` JSDoc. TypeScript associates the last
block with `DAYS_PER_CROP_YEAR`, leaving the `:2` module description detached.
The backlink itself is still at the top and still resolves; this is a readability
regression introduced by the F-02 fix, not a broken link. Proposed fix: merge the
`:2` sentence into the `:3-11` block (text only — see F-14).

## 5.4 Candidates for new backlinks (not added)

Step 5 does not require new links, but the remaining authority symbols that carry
no `@lat:` at all and would benefit from one in a later change include
`CANONICAL_VERSION` (canonical.ts:8), `ID_PREFIXES` (ids.ts:3),
`RNG_STREAMS` (rng.ts:7), `LAYER_BYTES`/`DEFAULT_MAX_GRID_MB` (lod.ts:31,34),
and `PROVIDER_TURN_RETENTION` (run-store.ts:106). Each is proposed as comment
text only; adding a `@lat:` line is itself a documentation edit, not performed.
