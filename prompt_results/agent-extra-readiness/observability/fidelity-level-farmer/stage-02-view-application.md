# Stage 2 - View application

Which slices does each level rewrite in `applyObservability` and
`applyAgentObservability`?

## Contract

`lat.md/providers.md#Fidelity and perturbation`: the transforms change what the
model sees, never canonical state. `full` returns the input untouched; `noisy`
rescales readings; `delayed` strips current-day notices, postings and events and
keeps only expired alerts; `missing` drops whole records and republishes
corrected counts.

## What the source shows (verified)

`applyObservability` (`src/farmbench/runner/observability.ts:185-275`) - main
observation:

| level | rewrites |
|---|---|
| `full` | none - returns the same object (`:190`) |
| `noisy` | `fields` water x(1+/-8%), temperature +/-1 C, GDD x(1+/-3%) (`:98-117`); `herds` health +/-3 pts, feed x(1+/-5%) (`:120-150`); may append one ambiguous alert (`:163-178,201`) |
| `delayed` | `notices` strictly earlier than today (`:218-220`); `activity.postings` and `activity.events` set to `[]` (`:221-225`); `alerts` kept only when `expiresAtTick` is absent or `<= tick` (`:226-230`) |
| `missing` | 20%-per-id removal from `fields`, `herds`, `workOrders`, `notices` (`:152-160,242-249`); republishes `fieldCount`, `workOrderCount`, `workOrderIds`, `noticeCount` (`:256-265`) |

`applyAgentObservability` (`:342-468`) - arbitrary read-only tool data:

| level | rewrites |
|---|---|
| `full` | none (`:353`) |
| `noisy` | numeric object properties whose key is in `NOISY_NUMERIC_KEYS`, multiplied by `1 + noise` (`:317-324,435-446`); optionally every finite number when `noisyScalars` is set (`:411-425`, not passed by the dispatcher) |
| `delayed` | under keys in `CURRENT_DAY_KEYS` (`notices`, `postings`, `events`, `transcript`, `activity`, `:283-289`), removes entries whose `day` equals the current day (`:431-434,470-505`) |
| `missing` | arrays whose leaf key is in `MISSING_RECORD_KEYS` (`:292-315`) lose records at 20% per id (`:397-409`); **no count is adjusted** and the note says "sibling totals remain as originally reported" (`:457-461`) |

Both functions are pure: they build new objects/arrays from the input and never
receive `FarmState`. `full` returns the input reference unchanged in both.

## Assessment

View-only is structurally true. The per-level policy is not uniform: the same
level rewrites different slices in the two functions (FL-06), and the missing
projection for reads deliberately does not reconcile counts (FL-01).

## Verdict

**View-only, but with two different policies behind one level name.**
