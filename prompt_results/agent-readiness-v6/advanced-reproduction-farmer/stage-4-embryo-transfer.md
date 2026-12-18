# Stage 4 — Embryo transfer

**Stage verdict: Partially functional.** `transfer_embryo` is exposed, reachable, executed and settled: a balanced 250,000-cent fee posts, a seeded 0.5 success stamps a recipient pregnancy with the donor's ledger-derived EPDs, and a unique transfer id is written. It is not fully functional because the handler skips the age/condition breeding-readiness check (ARF-M3), transfers are unbounded and recorded only on the recipient (ARF-M4), the recipient's donor stamp is never cleared and corrupts all later calves' parentage (ARF-H1), and the `forecastOnly` parturition row clamps its due date to day 365 of the same year (ARF-L1).

## Public surface and exact schema

| Item | Value | Evidence class |
|---|---|---|
| Tool / action | `transfer_embryo` / `transfer_embryo`, order 94.91, domain `livestock`, phase `M/A/E` | source-verified |
| Exported provider schema (current introspection) | `action`, `bred`, `days_bred`, `donor_herd_id`, `dry_run`, `guardianHerdId`, `guardian_herd_id`, `herd_id`, `recipient_herd_id`, `recipient_id`, `verb` | source-verified (+ committed-artifact `docs/reference/tools/livestock-7.json`) |
| Handler key reads | `stringArgAny(input,'donorHerdId','donor_id','donorId')` and `('recipientHerdId','recipient_id','recipientId')` | source-verified |
| Alias path | generated `donor_herd_id → donorHerdId`, `recipient_herd_id → recipientHerdId`, `recipient_id → recipientId` (and explicit `donorId → donorHerdId`, `recipientId → recipientHerdId`) in `TOOL_ARG_ALIASES`; `normalizeToolArgKeys` mirrors before handler | source-verified |
| Economics | `EMBRYO_TRANSFER_COST_CENTS = 250_000`, `EMBRYO_TRANSFER_SUCCESS = 0.5` | source-verified |

**AR-01 re-check:** the exported schema exposes `donor_herd_id` and `recipient_herd_id`/`recipient_id`; `registry-types.ts#GENERATED_TOOL_ARG_ALIASES` maps them to the camel keys the handler reads, and `normalizeToolArgKeys` applies the mirror at invoke. The historical "donorHerdId/recipientHerdId missing from provider schema" claim is **not reproducible** (source-verified).

## Complete trace

- **Registration / availability:** one entry in `advancedReproductionToolEntries`; unique in `TOOL_REGISTRY`; `availableToolsForState` hides it until `hasDomain(state,'livestock')` (`LIVESTOCK_ONLY_TOOLS`, registry.ts 1041–1074). Phase `M/A/E`.
- **Dispatch:** validate → normalize → handler; `seed` is taken from `context.seed` (fallback `'farmbench'`) at handler lines 69–70, i.e. state/context-derived, not caller-supplied.
- **Handler → engine:** `transferEmbryo(state, donorHerdId, recipientHerdId, clock, seed)` (`advanced-reproduction.ts:362–482`).
- **Gates (exact order, 369–402):** donor == recipient → `VALIDATION_ERROR`; missing donor/recipient → `UNKNOWN_HERD`; `breedable(donor) === null || breedable(donor) !== breedable(recipient)` → `FEEDLOT_NOT_BREEDABLE`/`WRONG_SPECIES` (covers feedlot and cross-species); recipient `breeding.status !== 'open'` → `BREEDING_NOT_READY`; cash < 250,000¢ → `INSUFFICIENT_FUNDS`. **There is no `isBreedingReady` call** — age and condition are not checked for either side (ARF-M3). Unlike `scheduleSyncProtocol`, which calls `isBreedingReady`, this handler admits an immature, thin or overconditioned donor/recipient.
- **Seeded success:** `rngPhaseCoordinate(year,'night','embryo_transfer',`${donor}:${recipient}`)`, `uniform(seed,'breeding.conception',clock.day,phase,0) < 0.5` (403–411). Donor EPDs/inbreeding come from `donorGeneticsStamp` (337–359) reading `state.genetics.records` filtered by `herdId` plus `resolveCalvingGenetics` — never from caller labels.
- **Record:** `id = ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}` where `globalTransfers` sums all herds' `transfers.length` (396–414). **The historical missing-unique-transfer-id item is resolved** (source-verified); no duplicate-id warning is raised here, and this id must not be re-reported as open.
- **Mutation (428–481):** on success sets recipient `breeding:{status:'bred',daysBred:0,species}` and `embryoDonorGenetics: stamp`; appends the transfer record **only to the recipient** (`transfers:[...transfers, record]`) — no donor-side record (ARF-M4). No `maxTransfers` cap check exists (ARF-M4); `invariants-extra.ts#assertExpansionState` (666–671) checks only `day ∈ 1..365` and boolean `succeeded`, not length or id uniqueness. A `scheduled` parturition row is appended with `forecastOnly:true` and `dueDay = Math.min(365, clock.day + gestationDays)`, `dueYearIndex: clock.yearIndex` (459–471) — clamped to the same year (ARF-L1); it is explicitly forecast-only and does not drive birth.
- **Settlement:** `pay()` posts balanced `veterinary debit / cash credit` and recomputes `finance.cashCents` from the ledger (137–155). Cost is charged on both success and failure (a real attempt fee), and no caller price is honoured.
- **Observation / alert:** no dedicated embryo-transfer notice; results are readable through `get_advanced_reproduction_status` (`transfers` per herd) and the read-only `herds` projection. The `donorHerdId` is preserved on the record, but the donor herd's own seam is untouched.
- **Exact source symbols:** `advanced-reproduction.ts#transferEmbryo`, `#EMBRYO_TRANSFER_COST_CENTS`, `#EMBRYO_TRANSFER_SUCCESS`, `#donorGeneticsStamp`, `#pay`; `livestock-genetics.ts#resolveCalvingGenetics`; `livestock-cohorts.ts:1433` (sole `embryoDonorGenetics` reader).

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | Single entry; schema exposes donor/recipient keys; aliases normalize to handler keys | Pass |
| Reachable | Requires owned compatible breedable herds, open recipient, ≥250,000¢ cash, `M/A/E` | Pass |
| Executed | Dispatcher → real handler → seeded draw → balanced pay → state append | Pass |
| Effective | Recipient becomes `bred`; donor EPDs stamped from persisted ledger; fee posts; unique id | Pass |
| Observable / recoverable | Specific rejection codes; status read shows transfers; **but no donor-side trail and no clear path to consume/clear the stamp** | Fail (ARF-H1, ARF-M4) |
| Settled / durable | Balanced ledger, id uniqueness by global count, invariant field validation | Pass |
| Repeatable / economical | Second transfer works; **readiness skipped, unbounded records, no cap** | Fail (ARF-M3, ARF-M4, ARF-L1) |
