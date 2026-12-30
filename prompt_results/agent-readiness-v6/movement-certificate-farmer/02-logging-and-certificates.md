# Stage 2 — Logging and certificates

Question: does one public action issue the permit, mint a state-derived
certificate and append the movement record, accepting the documented aliases and
scopes, while staying inside the live retention cap and paginated reads?

## Stage verdict

**Partially functional (source-verified)** — the movement action is exposed,
reachable, executed and effective, the cap and rollover are correct, and caller
forgery is refused/echoed; but its chain-audit write is a silent no-op (MC-1) and
the paginated read cannot be filtered to one herd (MC-7). No runtime probe was
run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — one `manage_livestock` registration; `movement`, `movement_permit`, `movement_paperwork` all route to `movementFollowup`; fallback schema admits `action`, `head`, `head_count`, `to_premises_id`, `counterparty_id`, `certificate_id`, `unreported`, `herd_id` | `livestock.ts:131-152`; `registry-livestock-followups.ts:1596-1603`; exported schema check |
| Reachable | yes — action string is free-form (no enum), requires an existing herd and `M/A/E` | `livestock.ts:136`; `registry-livestock.ts:410` |
| Executed | yes — `movementFollowup` calls `issueMovementCertificate`, which appends a `transfer` row and a high-water certificate id | `registry-livestock-followups.ts:145-380`; `livestock-movements.ts:258,386` |
| Effective | yes — the certificate is what `certificateForHerd` later finds for the sale gate; head must be a positive safe integer ≤ herd head | `livestock-movements.ts:278-300`; `livestock-movements.ts:439` |
| Observable & recoverable | partial — response returns `certificateId`, `premisesId`, `head`, scope and `ignoredArgs`; page read is bounded; refusal names `manage_livestock action:standstill_status` / `action:treat`; `get_livestock_movements` filter gap (MC-7); observation latest-row gap (MC-11) | `registry-livestock-followups.ts:216-247,365-400` |
| Settled & durable | yes — rows persist in `herd.movements`; `assertLivestock` requires unique ids, kind∈{purchase,sale,processing,transfer,birth,death}, integer head, date 1..365, non-empty ids, ≤256 rows | `invariants-livestock.ts:337-380` |
| Repeatable | yes — cap rollover pins the earliest purchase and slices to 255 before prepending (length 256); id high-water derives from persisted rows | `livestock-movements.ts:166-199`; deterministic check |

## Traces

### `manage_livestock action=movement|movement_permit|movement_paperwork` (`M/A/E`)

| Field | Value |
|---|---|
| Handler | `manageLivestock` → `manageLivestockFollowups` → `movementFollowup` (`registry-livestock-followups.ts:145`) |
| Argument fallbacks | `head`/`headCount` (default: `animalIds.length ?: herd.head`); `toPremisesId`/`destinationPremisesId`; `counterpartyId`/`buyerId`; `note`; `unreported` (`=== true` or `'true'`) |
| Animal scope | `parseAnimalScope` accepts `animalIds[]`, `tag`, `cohortId` (≤ `ANIMAL_IDS_PER_OP_CAP` = 100); the last appended row receives `animalIds` |
| Caller certificate | `certificateId` is stripped from the permit input and echoed once in `ignoredArgs` (MV-03 resolved) |
| Ignored clear flags | `IGNORED_MOVEMENT_CLEAR_FLAGS` = `certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete` — echoed, never honoured |
| Certificate identity | `movementCertificateId` = `MOV-<yearIndex>-<day>-<herdId>-<highWater+1>`, high-water scanned from persisted rows |
| Engine mutation | `appendHerdMovement(kind:'transfer', head, yearIndex, day, certificateId, premisesId=to ?? default)`; no head removed, no cash posted |
| Refusals | head not positive integer; head > herd.head; arrival standstill or `disease.quarantined` → `STANDSTILL_BLOCK`; active treatment withdrawal → `WITHDRAWAL_BLOCKED`; all return `state` unchanged |
| Chain-audit write | `recordChainAudit(..., dutyId:'records', evidenceTool:'manage_livestock')` returns state unchanged because `records.toolNames = ['get_document','file_report']` (MC-1) |
| Evidence class | source-verified |

### Retention cap, rollover and page read

| Field | Value |
|---|---|
| Cap | `HERD_MOVEMENT_CAP = 256` (single live authority; legacy `MOVEMENT_RECORD_CAP` gone) |
| Rollover | after slicing `-256`, if the earliest purchase row is absent, re-prepend it and slice the rest to `-255` → length exactly 256 (deterministic check: 1 purchase + 300 transfers → 256 rows, purchase kept) |
| `purchaseOnFile` | derived from the earliest purchase row on every append; survives eviction because the row is pinned |
| Page | `movementPage(herd, cursor, limit)` clamps cursor ≥ 0, limit 1..200, default 50; returns `{movements, nextCursor, total}` |
| PMID uniqueness | movement ids `MV-<herdId>-<n>` from a persisted high-water mark; certificate ids include year/day/herd; `assertLivestock` rejects duplicates |
| Evidence class | source-verified |

### Certificate resolution (`certificateForHerd`)

| Field | Value |
|---|---|
| Input | `herd`, `ordinal = yearIndex*365 + day` |
| Never-arrived | returns synthetic `CERT-NATIVE-<herdId>` when no purchase movement and no `purchaseOnFile` |
| Arrived | returns the newest non-empty `certificateId` from any movement with `candidateOrdinal <= ordinal` |
| Missing | returns `null` → the sale gate publishes `CERTIFICATE_REQUIRED` with enabling `manage_livestock action:movement` |
| Evidence class | source-verified |

## Notes

- A movement does not move the herd's `premisesId` (it stays the home premises);
  the destination is recorded on the movement row only. A separate
  `manage_livestock action=premises` sets the herd premises.
- `unreported: true` is not part of this compliant path: it only admits a move
  under a `high_path_ai` standstill for layer/broiler flocks and leaves a priced
  evasion marker (stage 4).
- The `movement_permit` and `movement_paperwork` aliases dispatch correctly but
  are not listed in `MANAGE_LIVESTOCK_ACTIONS` (MC-11).

