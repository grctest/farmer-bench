# Stage 3 — Capital lines

## Scope

`build_postharvest_line` and `build_processing_line`; trace `POSTHARVEST_LINES`,
`PROCESSING_LINES`, catalog kind validation, capital postings, NAV-bearing structures, unique
line ids, daily capacity and cash prerequisites.

## Audit record

- Seed: `1` (not executed) · Ruleset: `realism_v1` · Opening: `standard` ·
  Active domains: `farm`, `livestock`, `machinery`, `storage` · Horizon: 365 d × 4 phases
- Evidence class: `source-verified` only · runtime: not re-probed

## Evidence matrix

| Step | Public tool / action | Schema / registration | Availability | Handler → engine | Persisted state + invariant | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Processing line | `build_processing_line` (order 144.2, `field_work`, phase `M/A/E`) | closed schema with `kind`/`lineKind` (both accepted) | no availability predicate | handler validates `isProcessingLineId` → `buildProcessingLine` | `extendedSystems.valueAdded.lines` + a `structures` row sharing the id (`capacityKgPerDay`, `capacityUnit: 'kg/day'`, condition 100, `resaleValueCents = capitalCents`); id `VAL-<kind>-<year>-<day>-<seq>` with `lineHighWater` | `get_value_added_status.lines` | `postLedgerEntry` debit `structures` / credit `cash` for `capitalCents` | `src/farmbench/engine/value-added-processing.ts:785` `buildProcessingLine`, `:61` `PROCESSING_LINES` | `source-verified` |
| Post-harvest line | `build_postharvest_line` (order 141, `field_work`, `M/A/E`) | closed schema `kind`/`lineKind` | no availability predicate | `isPostharvestLineId` → `buildPostharvestLine` | `extendedSystems.postharvest.lines` + `structures` row sharing id; id `POST-<year>-<n>` | `get_postharvest_status.lines` | `postLedgerEntry` debit `equipment` / credit `cash` for `capitalCents` | `src/farmbench/engine/postharvest.ts:368` `buildPostharvestLine`, `:47` `POSTHARVEST_LINES` | `source-verified` |
| Kind validation | both builders | `isProcessingLineId` / `isPostharvestLineId` use `Object.hasOwn` | — | unknown kinds return `UNKNOWN_PRODUCT` before any ledger change | no state mutation on refusal | `get_*_status.profiles` publishes the closed profile table | none | `:553` / `:343` | `source-verified` |
| Duplicate guard | both builders | — | — | `ALREADY_INSTALLED` before the ledger posting | one owned line per kind | status list shows one row | no second posting | `value-added-processing.ts:796-800`, `postharvest.ts:376-378` | `source-verified` |
| Record cap | both builders | — | — | `RECORD_CAP_EXCEEDED` (`MAX_PROCESSING_LINES = 6`, `MAX_POSTHARVEST_LINES = 8`) | line array bounded; invariant asserts caps | — | none | `value-added-processing.ts:293`, `postharvest.ts:178`, `invariants-extra.ts:1033` | `source-verified` |
| Cash prerequisite | both builders | — | — | `state.finance.cashCents < profile.capitalCents` → `INSUFFICIENT_FUNDS` before mutation | no state change | refusal echoes kind | no posting | `value-added-processing.ts:801`, `postharvest.ts:381` | `source-verified` |
| NAV | scoring structures bucket | — | — | `collectRawSums` sums `structures[].resaleValueCents`; forced-liquidation applies `structures` haircut 0.5 | resale value condition-scaled | `get_nav_breakdown` | holding NAV carries the line at `capitalCents` | `src/farmbench/engine/scoring.ts:852-890`, `:1164` `structures: 0.5` | `source-verified` |
| Decommission | `decommission_processing_line` (146.5) / `decommission_postharvest_line` (146.4) | `lineId` | owned line | refuses while live batches exist (`PRECONDITION_FAILED`), then removes the line so `sell_structure` can release the structure | layer retains its `structures` row until sold | `get_value_added_status` | none at decommission | `value-added-processing.ts:893`, `postharvest.ts:472` | `source-verified` |

## Flower-specific line profiles (source-verified, `PROCESSING_LINES`)

| Kind | Capital | Capacity kg/day | Yield | Shelf life (d) | Labour min/kg | Energy c/kg | Register c/kg |
|---|---|---|---|---|---|---|---|
| `bouquet` | 1,800,000 c | 160 | 0.92 | 10 | 40 | 60 | 4,200 |
| `wreath` | 1,500,000 c | 120 | 0.85 | 14 | 55 | 40 | 3,600 |
| `dried_flowers` | 1,200,000 c | 200 | 0.35 | 365 | 18 | 320 | 5,800 |

Opening cash is `STARTING_CASH_CENTS = 10_000_000` (`src/farmbench/engine/scenario.ts:80`), so the
three flower lines together cost 4.5M and are reachable at the opening.

## Notes and gaps

- `MAX_PROCESSING_LINES = 6` caps the whole processing portfolio (not flower-specific); a farm
  running bouquet + wreath + dried_flowers uses three of the six slots.
- `PROCESSING_LINES` includes 3 food lines (cheese/butter/canning/freezing/curing) sharing the
  same cap; out of scope here except as the shared owner.
- Register prices are in-code with no catalog `processed_*` products (VA-06).

## Gate assessment

| Gate | Outcome |
|---|---|
| Exposed | Pass |
| Reachable | Pass — cash check, ids and capacity are state-derived; opening cash covers a flower line |
| Executed | Not runtime-probed |
| Effective | Pass — line id is the daily-capacity authority and the NAV-bearing structure shares it |
| Observable & recoverable | Pass — `ALREADY_INSTALLED`/`INSUFFICIENT_FUNDS`/`RECORD_CAP_EXCEEDED` and the status readout disclose lines |
| Settled & durable | Pass — capital posts once, structure survives ticks, NAV includes it |
| Repeatable & economical | Not assessed — no run |
