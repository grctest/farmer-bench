# Stage 4 - Id-sort semantics

## Contract

`lat.md/core-primitives.md#Identifiers` plus
`lat.md/design-decisions.md#Hash order`: ordering that reaches prompts and
hashes is by UTF-16 code units, never locale-dependent, so the agent's view is
stable across machines and phases.

## What works (source-verified)

- `src/farmbench/core/canonical.ts#compareCodeUnits` (lines 213-215) is a plain
  `<`/`>` comparison; `engine/observe-alerts.ts#byId` (4082-4087) uses it.
- The capped notice list is fully sorted: `notices = [...keptActionable,
  ...passive].sort(byId)` (`observe-views.ts:4572-4575`). The same state always
  yields the same order, and the sort is stable under the deterministic id set.
- Ids are suffix-allocated (`base`, `base-2`, ...) so a suffixed twin sorts
  after its base (`core/ids.ts:134-143`).

## What is broken or missing

- **N-01 (High):** the provider prompt takes `.slice(-25)` of the id-sorted
  list (`providers/prompt.ts:693-700`). Lexicographic tails are kept, not the
  most recent or most actionable. Concretely, synthetic cold-exposure notices
  use lowercase ids `machine:cold-exposure-comparator:<year>:<day>:<machineId>`
  (`engine/machinery.ts:1760`); lowercase `m` (109) sorts after every uppercase
  prefix such as `NOTICE` (78), `POND` (80) and `ZONE` (90). In a cold snap the
  comparator notices therefore survive the trim while `NOTICE-*` entries - the
  majority of real notices - are dropped first. This is the opposite of the
  engine's actionable-first intent.
- **N-05 (Low):** `actionableNotices` is counted before both caps
  (`observe-views.ts:4542-4550,5144`), so it describes the merged list, not what
  the agent can actually see; after the prompt trim it can overstate the
  visible actionable set by an arbitrary amount.
- **N-06 (Low):** the prompt trim is invisible to the agent: the prompt contains
  no truncation marker for notices, only the window telemetry records
  `trimmedSections` (`providers/prompt.ts:866-873,935`). The agent must infer
  the trim from `noticeCount` vs the list length.

## Evidence

| Claim | Source |
| --- | --- |
| Code-unit ordering | `core/canonical.ts:213-215`; `observe-alerts.ts:4082-4087` |
| Final id sort | `observe-views.ts:4572-4575` |
| Id-tail prompt trim | `providers/prompt.ts:693-700` |
| Lowercase comparator ids | `engine/machinery.ts:1760` |
| Pre-cap actionable count | `observe-views.ts:4542-4550,5144` |
| Silent trim | `providers/prompt.ts:866-873,935` |

Phase-to-phase stability of a live view: **not re-probed**.
