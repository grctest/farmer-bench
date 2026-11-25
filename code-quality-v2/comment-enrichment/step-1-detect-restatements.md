# Step 1 — Detect restatements

Step 1 of the prompt: find comments that only paraphrase the symbol name, or
carry no Purpose/Owner/Sync information at the point of definition.

## 1.1 What was already fixed (verified present)

The prior audit's Priority-1 set was re-read from current source and is intact:

| Symbol | File:line | Current state |
|---|---|---|
| `Money` | `core/money.ts:5-13` | Full Purpose/Owner/Sync, `@lat:` at `:4` |
| `DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY`, `TICKS_PER_CROP_YEAR` | `core/calendar.ts:3-30` | Full Purpose/Owner/Sync |
| `CANONICAL_SYSTEM_ORDER` | `engine/tick.ts:15-25` | Full Purpose/Owner/Sync, two `@lat:` at `:13-14` |
| `createFinanceSystem` | `engine/finance-system.ts:75-85` | Full Purpose/Owner/Sync, two `@lat:` at `:73-74` |
| `STANDARD_SPATIAL`, `REALISM_SPATIAL`, `parseRulesetId`, `parseSpatialCellM`, `parseLivestockDetail` | `engine/run-config.ts:46-128` | Full Purpose/Owner/Sync |
| `buildObservation` | `engine/observe.ts:1168-1178` | Full Purpose/Owner/Sync, `@lat:` at `:1167` |
| `ERROR_CODES` (symbol-level `//` block), `ErrorCode` | `core/errors.ts:14-17,60` | Code-set parity Sync present |
| `CANONICAL_TOOL_ERROR_CODES`, `CanonicalToolErrorCode` | `tools/tool-codes.ts:22-46` | Full Purpose/Owner/Sync |
| GDD / apiary / crop-valuation / elevator constants | `core/units.ts:166-170`, `engine/apiary-quality.ts:25-37`, `engine/crop-valuation.ts:5-18`, `engine/elevator.ts:19-35` | Units + calibrated/provisional status present |

`catalog/schemas.ts:61-66` (`CropId`) still matches the CONTRIBUTING worked
example verbatim. No proposed deletion of any of these.

## 1.2 Still failing the bar — fresh, source-verified

These are the highest-value remaining restatements. Each was read directly;
line numbers are from the current tree. All are detailed with before/after in
[findings-and-fixes.md](findings-and-fixes.md).

1. **Truncated fragment** — `src/farmbench/validity/exploits.ts:142`
   `/** Every exploit bot named by */`. The sentence never closes. This is the
   only comment found that is syntactically a doc comment but semantically
   empty. Backlinks at `:140-141` point at `design-decisions#Gameability
   resistance`.
2. **Hash-format pin restatement** — `src/farmbench/core/canonical.ts:7-8`
   `/** Shared canonical version constant used across canonical calculations. */`
   above `CANONICAL_VERSION = 1`. The value is interpolated into the digest
   prefix at `:41` (`farmbench-canonical-json-v${CANONICAL_VERSION}\0`), so this
   is a comparability authority, not a generic constant.
3. **Identifier prefix table** — `src/farmbench/core/ids.ts:2-3`. The module JSDoc
   sits above `ID_PREFIXES`, which has no own comment; `core-primitives.md:11`
   calls this table the authority for typed-ID prefixes and `parseId` back-parsing.
4. **RNG stream vocabulary** — `src/farmbench/core/rng.ts:6-7` `RNG_STREAMS`.
   Carries partial intent ("isolating stochastic domains for replay stability")
   but no Owner/Sync; stream names and order are seed addresses
   (`design-decisions.md:11`, `uniform` at `rng.ts:96-105`).
5. **System assembly counterpart** — `src/farmbench/engine/systems.ts:156`
   `createStandardSystems`: "Builds the standard system set used by tool-driven
   and scripted runs." Its sibling `standardSystemNames` (`:128-135`) explicitly
   requires the two to stay in sync, but the builder carries no such warning.
6. **Resource-discipline constants** — `src/farmbench/engine/spatial/parallel/lod.ts:30-38`:
   `LAYER_BYTES`, `DEFAULT_MAX_GRID_MB` and `estimateGridMB` are all
   "Shared X used across lod calculations" / "Estimates grid memory…" with no
   Owner/Sync, despite the `@lat:` link at `:36` and `design-decisions.md:53`.
7. **Evidence-over-claims vocabulary** — `src/farmbench/validity/methodology.ts:107`
   `METHODOLOGY_CHECKS` and `src/farmbench/validity/exploits.ts:360`
   `runExploitBotSuite` are one-line restatements under `@lat:` backlinks.
8. **Partial comments on cited symbols** — `src/farmbench/persistence/run-store.ts:105`
   `PROVIDER_TURN_RETENTION`; `src/farmbench/core/fallback-warnings.ts:15,23`
   `withFallbackWarnings` / `recordFallbackWarning`;
   `src/farmbench/core/first.ts:14` `firstOrThrow`;
   `src/farmbench/engine/run-config.ts:156` `resolveLivestockDetail`;
   `src/farmbench/core/rng.ts:89,96` `RNGStream` / `uniform`.
9. **Unit/status siblings still thin** — `src/farmbench/engine/apiary-quality.ts:23`
   `FORAGE_MIN_BLOOM_TEMP_C` ("band (C)" for a symbol that is the *minimum*);
   `src/farmbench/engine/elevator.ts:34,40` `TRUCK_PAYLOAD_LB`,
   `ELEVATOR_OPERATING_HOURS_PER_DAY`.

## 1.3 Volume / triage reality

Shell-based scans (intermittently truncated by the environment EIO problem — see
[validation-evidence.md](validation-evidence.md)) still found hundreds of
templated restatements: ~127 `Named … used across`, ~237 `Shared … used across`,
~559 `Structured … exchanged between`. The prior audit measured ~1,676 total.
The exact totals are unreliable in this environment, but the conclusion is not:
**Priority 2 of the prior triage policy was never implemented.** A blanket
rewrite is not proposed; see F-12 in findings-and-fixes.md for the staged policy.
