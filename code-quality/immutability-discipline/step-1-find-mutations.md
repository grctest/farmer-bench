# Step 1 — Find mutations

Locate assignments into state objects, `push`/`splice` on state arrays, and direct
writes to nested domain records. This is a source-verified inventory of the
`src/farmbench/` tree; it proposes no edits.

## 1.1 Method

Read-only scans (run from the project root, nothing modified):

```sh
grep -rEnE '(const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*(state|next|current|draft)\.[A-Za-z_$][\w$.]*\s*[;=]' src/farmbench --include='*.ts'
grep -rPn '\b(?:state|next|current|draft)\.[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\[[^\]]+\])*\s*=(?!=)' src/farmbench --include='*.ts'
grep -rEnE '\b(state|next|current|draft)\.[A-Za-z0-9_.\[\]]*\.(push|splice|sort|reverse|pop|shift|unshift|fill|copyWithin)\(' src/farmbench --include='*.ts'
grep -rEnE '\bdelete\s+[A-Za-z_][A-Za-z0-9_]*\.' src/farmbench --include='*.ts'
grep -rEn 'Object\.(assign|defineProperty)|Reflect\.set' src/farmbench --include='*.ts'
```

Two Python helpers in `/tmp/opencode/immutability_scan*.py` traced each local
alias of a state sub-object forward up to 160 lines and flagged aliases followed
by a property write or a mutating array method. The second (strict) pass reported
**0** aliased-then-mutated state references; the first pass's 26 hits were all
false positives from `===` comparisons or `push` on a different (fresh) local.

## 1.2 Direct writes to `FarmState`: none

| Pattern | Hits in `src/farmbench/` | Assessment |
|---|---|---|
| `state.<path> = …` (single `=`) | 0 | The only two regex matches are type annotations: `engine/bees.ts:805` and `:1209` declare `let hiveHazardNotices: typeof state.notices = []` / `let winterLossNotices: typeof state.notices = []`. |
| `state.<path>.push/splice/sort/…(` | 0 | No state-owned array is mutated in place. |
| `state.<path>[i] = …` | 0 | Bracket-index assignment count across `src/` is 0. |
| `state.<path> += / ++ / --` | 0 | — |
| Local alias of state sub-object, then mutated | 0 | Strict scan result. |
| `Object.assign` / `Reflect.set` into state | 0 | The only `Object.defineProperty` (`engine/memory.ts:612`) targets a freshly spread `sectionEntries` (`:582`). |
| `delete state.<path>` | 0 | All three `delete` hits target fresh copies (§1.3). |
| State-root spreads | 1,404 | New objects are the dominant construction style. |

The only deliberate mutable object that *looks* like state is the per-herd scratch
context `LivestockHerdTickContext`, declared "Mutable context shared while
advancing one herd through a tick" (`engine/livestock-tick.ts:118`). Its
`tick.fields` / `tick.inventory` / `tick.ledger` / `tick.detailGenetics` writes at
`:1264-1267` are copied back by the owner `engine/livestock.ts:536-539` into a
**new** state; the context itself is never part of `FarmState`.

## 1.3 `delete` sites are copy-only

| Site | Target | Why it is safe |
|---|---|---|
| `engine/land-enterprises.ts:250-252` | `next` from `{ ...field }` | Deletes `enterpriseUse` from a fresh field copy returned by `state.fields.map(…)`. |
| `engine/land-enterprises.ts:301-305` | `next` from `{ ...candidate }` | Same pattern inside `terminateLandEnterprise`. |
| `engine/owner-exposure.ts:79-84` | `extendedSystems` from `{ ...state.extendedSystems }` | Deletes `ownerExposure` from a fresh copy and returns `{ ...state, extendedSystems }`. |
| `engine/memory.ts:574,597,612` | `sections` / `sectionEntries` / `entries` | All are fresh spreads at `:541`, `:549-551`, `:582`; `Object.defineProperty` writes into `sectionEntries` before `entries[section] = sectionEntries` at `:619`. |

These are the canonical "delete on a copy" pattern and must be preserved. They are
listed as a positive control, not a finding.

## 1.4 Array mutators target fresh arrays

1,013 mutation-method calls exist across `src/farmbench/`, but representative
hot-spots all operate on fresh arrays or observation/validation locals:

- `engine/effects.ts:152,160,168,191` builds `inventory` / `notices` /
  `scheduled` with `[...state.<array>, …]` before any append.
- `tools/registry/machinery.ts:746-753` uses `const scheduled = [...state.scheduled]`
  then `scheduled.push(…)`.
- `engine/observe-views.ts:248-251` uses `[...state.inventory].filter(…).sort(byId)`
  — a fresh array, and a view not state.
- `engine/scheduler/zone-commit.ts:105` uses `const fields = [...state.fields]` then
  assigns `fields[fieldIndex] = { ...field, … }`.
- `runner/dispatcher.ts:1526` `results.push(result)` appends to a local results array.

## 1.5 Canonical-shape defect class discovered here

Although no in-place writes exist, three sites put **explicit `undefined`-valued
own properties** into objects that can be part of state:

- `engine/livestock-tick.ts:1170-1176` — `newbornHead: undefined` branch.
- `engine/poultry.ts:429-434` — `moltDay: undefined, moltYearIndex: undefined`.
- `engine/scheduler/zone-commit.ts:106-110` — dead `stamp` object with two
  `undefined` fields, neutralized by `void stamp`.

`core/canonical.ts:87-89` rejects `undefined`, so these are not merely hash-order
risks: they would make `stateHash()` throw if exercised. Full analysis and
proposed rewrites are in [step-3](step-3-preserve-canonical-shape.md) and finding
**F-01**.

## 1.6 Conclusion

The "find mutations" step finds **no in-place `FarmState` mutation to eliminate**.
The only actionable mutation-adjacent defect is the `undefined`-key class in §1.5,
which is a canonical-omission violation rather than a shared-reference violation.
Cross-checks that support the conclusion: `tests/unit/engine/state-immutability.test.ts:22-55`
deep-freezes state and completes three ticks without a write; `bun run golden`
reproduces all 1,460 phase hashes (see [step-6](step-6-validation.md)).
