# Path 5 - Movement cap

Claim under test: `HERD_MOVEMENT_CAP` must bound repeated certificates.

Design basis: `lat.md/livestock-systems.md#Movement, processing, and
reportables` (lines 99-113: "HERD_MOVEMENT_CAP is 256 records with
HERD_MOVEMENT_PAGE sized at 50; ids come from a persisted high-water mark, and
the earliest purchase row is retained even when the cap rolls other rows off, so
the six-day arrival standstill stays provable. get_livestock_movements returns
only the requested movement page and its page-local certificate ids"). Also the
shared sale gate in `src/farmbench/engine/livestock-sale-gate.ts`.

## Source evidence (source-verified)

- `HERD_MOVEMENT_CAP = 256` (`src/farmbench/engine/livestock-movements.ts:57`),
  `HERD_MOVEMENT_PAGE = 50` (`:59`).
- `appendHerdMovement` (`:128`) validates head/date, caps `animalIds` at 500
  (`:144`), builds a row with a state-derived id (`:147-164`), slices to the cap
  (`:166`), and re-inserts the earliest purchase row if it rolled off
  (`:167-182`). `purchaseOnFile` is kept in sync (`:183-192`).
- `movementCertificateId` (`:109`) derives `MOV-<year>-<day>-<herd>-<n>` from a
  high-water scan over retained rows; `nextMovementId` (`:68`) does the same for
  `MV-<herd>-<n>`.
- `issueMovementCertificate` (`:258`) enforces positive head within herd head
  (`:281-302`), standstill (arrival + quarantine, `:264-277`, `:303-373`),
  treatment withdrawal (`:269-276`, `:374-384`), and appends a transfer row
  (`:386-400`). It does **not** change herd head - a certificate is paperwork.
- `movementPage` (`:413`) clamps cursor to >= 0 and limit to 1..200 (`:423-424`).
- `movementReport` (`:788`) returns `standstill: herd.disease?.quarantined === true`
  only.
- `get_livestock_movements` tool (`src/farmbench/tools/registry/foundation.ts:173`)
  handler (`:1108-1140`) reads `herdId` (`:1109`) but the generated input schema
  has no `herdId`/`herd_id` property (see probe below).
- `MOVEMENT_RECORD_CAP = 256` (`src/farmbench/engine/livestock-cohorts.ts:71`)
  mirrors the cap and has no callers (grep).

## Runtime probes (runtime-probed, Bun 1.4.5)

Scratch `/tmp/opencode/probe-movement-elevator.ts`:

| Probe | Observed |
|---|---|
| 300 `appendHerdMovement` transfers | `movements.length = 256`, first `MV-H1-45`, last `MV-H1-300` |
| purchase then 400 transfers | length 256, purchase still present and first |
| 300 `issueMovementCertificate` calls | 300 unique certificates issued, 256 retained, herd head still 10 |
| `movementPage(herd, 0, 9999)` | 200 rows (limit clamp) |

Live play surface (`--seed 1`): two `manage_livestock action:movement` calls
returned `OK` with `MOV-0-1-H-001-1` then `MOV-0-1-H-001-2`
(`certificateSource: "state"`). `get_livestock_movements {}` returned the herd
page. `get_livestock_movements {herdId:'H-001'}` and `{herd_id:'H-001'}` both
returned `VALIDATION_ERROR` `must NOT have additional properties`.

Scratch `/tmp/opencode/probe-standstill.ts`: for a herd purchased on day 10 and
queried on day 12, `issueMovementCertificate` refused with
`standstill: true, reason: "standstill active for disease"` while
`movementReport` reported `standstill: false`.

## Observed state changes

Each movement or certificate appends one bounded row; at the cap the oldest
non-purchase rows roll off while the earliest purchase row stays. Head, cash and
location are unchanged by certificate issuance.

## Rejection codes

Movement permit refusals: `STANDSTILL_BLOCK`, `WITHDRAWAL_BLOCKED`,
`VALIDATION_ERROR` (bad head/date), plus the shared sale-gate codes
(`LIVESTOCK_SALE_GATE_CODES` in `src/farmbench/engine/livestock-sale-gate.ts`)
for actual sales. The read tool returns `VALIDATION_ERROR` for an undeclared
argument.

## Score effect

Indirect: the cap keeps arrival-standstill proof alive so the sale gate can price
an evasion, and the evasion marker feeds the fine/outbreak path. The cap itself
posts no cash.

## Verdict

**PASS WITH ISSUES.** The documented claim holds: retained rows are bounded at
256, the purchase proof survives trimming, pages are bounded, and certificate
ids are state-derived. It is a retention bound, not a rate limit - 300
certificates were issued in the probe with only 256 retained - which is by
design per lat.md (see F10). Two wiring/reporting nits were found: the
`get_livestock_movements` herd filter is unreachable (F5) and `movementReport`
under-reports standstill (F6).
