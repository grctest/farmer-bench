# Seam 4 — persisted herd records drive inventory and NAV after a tick

## Design contract

- `lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth and is
  reconciled from the persisted state; `reconcileNavBreakdown` keeps the parts
  summing to the whole.
- `lat.md/livestock.md#Herds`: head count and value changes settle through
  `settleMortality`/the live herd path and the ledger; projections return a
  number nobody posts.

## Source anchors

| Anchor | Role |
|---|---|
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (256) | Runs every domain check, including `assertLivestock` and the positive-quantity list containing `livestock.${herd.id}.head` (1761). |
| `src/farmbench/engine/state/invariants.ts` positive-quantity check (299-311) | Rejects non-safe/non-integer or negative state quantities. |
| `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` (514) | Checks herd reserves, health, sow cap and depth seams; no per-species head ceiling. |
| `src/farmbench/engine/housing.ts#assertHousingInvariants` (727) | Checks over-capacity only for herds bound to a `housingId`; un-housed herds are not bounded. |
| `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#reconcileNavBreakdown` | Publish the per-bucket breakdown and reconciliation. |

## Runtime probe (seed `1`, after one `advance_one_day`)

| Observation | Value |
|---|---|
| `H-001` head | `57` (matches `get_herd_status`) |
| `H-001` valueCents | `45,600` (= 57 × 800 c) |
| `get_nav_breakdown` totalCents | `22,018,136` |
| holding / forced | `22,018,136` / `17,274,006` |
| livestock bucket | `45,600` — equals the persisted herd `valueCents` |
| reconciliation | `balanced: true`, `assetsCents: 22,072,136`, `liabilitiesCents: 54,000`, `expectedTotalCents: 22,018,136`, `differenceCents: 0` |
| receivables bucket | `0` before and after (no projection minted a receivable) |
| ledger `livestock` account | `0 → −2,400` from the single mortality write-off posting |
| `assertStateInvariants(afterTick)` | passes |

The inventory/NAV bucket follows the persisted `HerdState` (`head` + `valueCents`)
exactly; no projection value appears in a bucket.

## Guard-gap finding

An injected post-tick state with `head = 59.988` (the raw projection float) is
rejected by the positive-quantity invariant, but an injected
`head = 1_000_000_000` is **accepted** by `assertStateInvariants` for the
un-housed layer herd. There is no per-species head ceiling in
`assertLivestock` and `assertHousingInvariants` only bounds herds with a
`housingId`. No live writer puts a projected head into state, so this is a
defence-in-depth gap rather than an exploit; see `findings-and-fixes.md` F2.

## Evidence classes

- Bucket, reconciliation and ledger figures: `runtime-probed`.
- Invariant coverage statements: `source-verified` plus `runtime-probed` for the
  two injected variants.
