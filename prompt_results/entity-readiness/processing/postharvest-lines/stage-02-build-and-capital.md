# Stage 02 — Build and capital

## Stage verdict

**Pass for the first build; fail for the rebuild recovery path.** `buildPostharvestLine` charges line-specific cents from state, posts a balanced ledger entry, appends a NAV-bearing structure, refuses a second line of the same kind, and rejects an underfunded build without mutation. The decommission → rebuild path can reuse a retained structure id and is rejected by the dispatcher's structure-id uniqueness invariant.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Build tool registration | `build_postharvest_line` at `src/farmbench/tools/registry/crop-animal-expansion.ts:79`; domain `field_work`, phase `M/A/E`; `lineKind`/`kind` and `lineId` appear in its provider schema | source-verified |
| Reachable | No prerequisite; cash is the only gate | `postharvest.ts:390-393`: `INSUFFICIENT_FUNDS` when `cashCents < profile.capitalCents` | source-verified |
| Executed | Handler routes to engine and returns the new line id | `crop-animal-expansion.ts:85-103`; `buildPostharvestLine` at `postharvest.ts:368-470` | source-verified |
| Effective | Capital is line-specific and charged from state | Profiles at `postharvest.ts:47-92`; posts `equipment` debit / `cash` credit at `postharvest.ts:420-431`; `finance.cashCents` is re-derived from the ledger at `postharvest.ts:436-440` | source-verified |
| Effective | NAV-bearing structure appended | `structures` row with `id = line.id`, `capacity = capacityKgPerDay`, `capacityUnit: 'kg/day'`, `condition: 100`, `resaleValueCents: capitalCents` (`postharvest.ts:441-450`); counted once in `computeNav` (`scoring.ts:884-895`) | source-verified |
| Effective | Idempotence guard for repeated kind | `ALREADY_INSTALLED` check at `postharvest.ts:381-384`, before any ledger posting | source-verified |
| Recoverable | Failed build posts nothing | All failure branches return the original `state` unchanged (`crop-animal-expansion.ts:99-103`); no ledger or structure mutation precedes the cash check | source-verified |
| Settled / durable | Structure/line pair and sell-structure guard | The structure row and `postharvest.lines` record share one id; `sell_structure` refuses while the line is live, naming `decommission_postharvest_line` (`src/farmbench/tools/registry/structures.ts:92-102`) | source-verified |
| Invariants | Structure ids must be unique | `state/invariants.ts:889` rejects duplicate structure ids; `assertStateInvariants` is run by the dispatcher at `runner/dispatcher.ts:1660` | source-verified |
| Recovery | Decommission retains the NAV structure | `decommissionPostharvestLine` removes the line record but explicitly retains the structure row (`postharvest.ts:472-505`) | source-verified |

## End-to-end trace

| Trace point | Exact source |
|---|---|
| Public tool | `build_postharvest_line` (`crop-animal-expansion.ts:79`), `decommission_postharvest_line` (`registry/value-added-processing.ts:346`) |
| Schema | Provider schema lists `lineKind`, `kind`, `lineId` for build; decommission lists `lineId`. No `required` group; an empty build reaches the handler and returns `UNKNOWN_PRODUCT` (see F-09). |
| Registration / availability | `field_work` (`build`) / `operations` (`decommission`), phase `M/A/E`; no prerequisite or state predicate. |
| Handler | `build` handler at `crop-animal-expansion.ts:85-103`; decommission at `registry/value-added-processing.ts:355-372`. |
| Engine mutation | `buildPostharvestLine` (`postharvest.ts:368-470`), `decommissionPostharvestLine` (`postharvest.ts:472-505`). |
| Scheduler / Night | Synchronous; no work order. The monthly structure wear pass (`finance/structure-wear-night.ts`) later changes structure condition. |
| Persisted state | `extendedSystems.postharvest.lines` + `state.structures`. Line id format `POST-<yearIndex>-<n>`. |
| Invariants | `MAX_POSTHARVEST_LINES`, line field validation (`state/invariants-extra.ts:168-191`); unique structure ids (`state/invariants.ts:889`). |
| Observation / alert | Structure sell gate (`structures.ts:92-102`); `get_postharvest_status` lists the new line; `profit-opportunities.ts:101` advertises `build_postharvest_line`. |
| Ledger / NAV | `equipment` debit + `cash` credit (equal amounts); structure `resaleValueCents` included once in the `structures` NAV bucket. |
| Exact symbol | `buildPostharvestLine` (`postharvest.ts:368`), `decommissionPostharvestLine` (`postharvest.ts:472`), `postharvestLineForStructure` (`postharvest.ts:153`), `structureInUse` (`structures.ts:60`). |

## Finding attached to this stage

- **F-01 (High):** after `decommission_postharvest_line` retains the structure row, `buildPostharvestLine` allocates `nextLineIndex` from `postharvest.lines` only (`postharvest.ts:397-412`). Rebuilding the same kind in the same crop year reuses `POST-<year>-<n>` and appends a duplicate structure id. The dispatcher's invariant check rejects the state with `INVALID_STATE`/`INVARIANT_VIOLATION` (`runner/dispatcher.ts:1660-1675`, `state/invariants.ts:889`), so the documented release/reinstall path cannot complete. No cash is committed because the state is rejected.
- **F-06 (Low):** the `RECORD_CAP_EXCEEDED` guard at `postharvest.ts:385-387` cannot be reached through the public tool because only five kinds exist and each kind is single-install.

