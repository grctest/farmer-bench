# Step 1 — Flag vague names

Inventory of names whose role is not obvious at the declaration, found by fresh source greps and confirmed by opening the surrounding code. `src/**/catalog/data/**` data files are excluded (catalog values, not code identifiers).

## 1.1 Single letters and abbreviations (open)

| Location | Symbol | What it actually holds | Disposition |
|---|---|---|---|
| `src/farmbench/engine/imagery.ts:55-57` | `ImageryValues.vigour`, `.moisture`, `.nitrogen` | Bounded `0..1` indices, not masses or percentages | Findings N-01 (High) |
| `src/farmbench/engine/calibrated-livestock.ts:149-150` | `b`, `c` | Wood-lactation shape and decay exponents | N-05 (Medium) |
| `src/farmbench/engine/livestock-depth.ts:45,50,51` | `n`, `num`, `den` | Entry count, covariance numerator, variance denominator of a BCS regression slope | N-08 (Medium) |
| `src/farmbench/engine/livestock-reserves.ts:741` | `n` | Entry count of the same slope calculation (sibling spells out `numerator`/`denominator`) | N-08 (Medium) |

Evidence for the regression pair:

```ts
// livestock-depth.ts:45-56
const n = entries.length;
const meanX = (n - 1) / 2;
let num = 0;
let den = 0;
...
const slope = den > 0 ? num / den : 0;
```

```ts
// livestock-reserves.ts:741-746
const n = entries.length;
...
let numerator = 0;
let denominator = 0;
```

The sibling module already uses the self-describing form, so this is an internal consistency gap rather than a style preference.

## 1.2 Generic `result` / `value` / `found` / `done` / `temp` names (open)

| Location | Symbol | Actual role | Disposition |
|---|---|---|---|
| `src/farmbench/runner/dispatcher.ts:197,706,896,1182,1283,1342,1525` | `result` (params/locals typed `ToolEnvelope`) | A tool response envelope, not an arbitrary result | N-07 (Medium) |
| `src/farmbench/engine/emergency-response.ts:213` | `done` | `Set<string>` of already-completed playbook action ids | N-10 (Low) |
| `src/farmbench/engine/scheduler/work-orders.ts:875` | `done` | `0..1` zone completion fraction (`zoneProgress / 100`) | N-10 (Low) |
| `src/farmbench/engine/letters.ts:269,290,338`; `src/farmbench/tools/registry/housing.ts:229,380,525` | `found` | A found entity record, not a boolean | N-11 (Low) |
| `src/farmbench/validity/performance.ts:342` | `temp` | A temporary **directory path** from `mkdtemp` | N-10 (Low) |

Representative evidence:

```ts
// emergency-response.ts:213
const done = new Set(incident.actions.map((entry) => entry.action));
// work-orders.ts:875
const done = (zoneProgress[zone.id] ?? 0) / 100;
// letters.ts:269
const found = findLetter(state, letterId);
if (found === undefined) return { ok: false, code: 'NOT_FOUND' };
```

Other `const result = someCall(...)` locals (for example `engine/commands.ts:127,131`, `engine/livestock.ts:152`, `season/attempt.ts:484`) are immediate, obviously typed call results and are **not** flagged: renaming them would add noise without adding information.

## 1.3 Verified already fixed (no action)

- `src/farmbench/engine/scoring.ts:280-309` now uses `nitrogenSufficiencyRatio`, `phosphorusSufficiencyRatio`, `potassiumSufficiencyRatio`, and `soilQualityFactor` — the former `n`/`p`/`k`/`factor` are gone.
- `src/farmbench/engine/calibrated-finance.ts:455` uses `denialTriggers`; `livestock-depth.ts:270` uses `windTerm`; `weather.ts:214` uses `mixedWord`; `validity/performance.ts:285` uses `percentileValues`.
- `src/farmbench/validity/exploits.ts:330` uses `buildExploitResult(...carriesRisk...)` with an enriched Purpose/Owner/Sync comment.

These are the reference style for the open items above; see [findings-and-fixes.md](findings-and-fixes.md).
