# Stage 5 — Bin entry

Gate verdict: **Not fully functional — Partially functional with High defects**
(source-verified). Entry, denial recording, and dust/fire loss are live, but
the confined-space gates auto-pass and the two public paths diverge.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `bin_entry lotId` | operations order 59.8, M/A/E | inline: gate + incident + record + exposure | binEntries, safety.incidents, ownerExposure | owner injury roll consumes exposure | extendedSystems.binEntries (≤40) | ENTRY_DENIED/OK + reasons + ignoredArgs | incident 5,000c; dust loss losses/inventory | tools/registry/operations.ts:613-710 | source-verified | Partial (High) |
| `manage_storage action=enter_bin` | storage entries | `enterBin → performBinEntry` | binEntries only (+loss) | same | binEntries | OK/ENTRY_DENIED + risk | dust loss only | tools/registry/storage.ts:711-731; engine/bin-entry.ts:160 | source-verified | Partial (High) |
| `get_bin_safety_status` | infrastructure order 59.96 | `binSafetyStatus` read | none | n/a | — | dust/fire only, no O₂/harness/observer | none | engine/bin-entry.ts:220-266 | source-verified | Partial |

## Trace

**Shared gate (`resolveBinEntrySafety`, engine/bin-entry.ts:56–111):**

- Oxygen: persisted probe `binEntrySafety.oxygenPct` if present, else
  `BIN_ENTRY_SAFE_OXYGEN_PCT = 21` (32, 62–68). Grep of src shows
  `binEntrySafety` is **never written** by any tool/engine path (only the
  declaration at bin-entry.ts:14 and the read at :60). Therefore oxygen is
  21% forever through the public surface — the gate can never deny on oxygen.
- Harness: lot with `/harness/i` productId, OR **any** PPE stock line with
  usable qty ≥1 (69–79) — gloves/goggles satisfy "fall-protection harness".
- Observer: any employed, uninjured, non-resigned worker; if a persisted
  observerId existed it would scope, but nothing writes it (81–88). With a
  crew hired, observer is auto-true.
- Crusted grain: `input['crustedGrain'] === true` (91) — the *only*
  discriminating gate, and it is pure caller attestation (agent can simply
  omit/false it). Caller oxygen/harness/observer keys are echoed in
  `ignoredArgs` (94–96) — anti-forge works, but the defaults make forgery
  unnecessary.
- `binEntryAllowed` (engine/drying.ts, referenced at bin-entry.ts:175) is fed
  these resolved values; reasons propagate.

**Path divergence (the core finding):**

- `bin_entry` (operations.ts:622–707): unknown non-empty lot → `UNKNOWN_LOT`
  with **no state change** (635–637); empty lotId proceeds (risk 0,
  `recordBinEntry` no-ops for missing lot, bin-entry.ts:281–283) and returns
  OK with `lotId: null` — a successful confined-space entry into no bin.
  Denied → `recordSafetyIncident` books 5,000c
  (`SAFETY_INCIDENT_COST_CENTS`, engine/safety.ts:156) to
  professional_fees/cash-or-payable and increments `safety.incidents`
  (644–647), then records the denied entry (648–657), code `ENTRY_DENIED`.
  Allowed → records entry + `resolveOwnerExposure(guarded: true)` with a
  fixed id `EXPOSURE-BIN-${lotId}-${day}` (681–690).
- `manage_storage enter_bin` (storage.ts:711–731): `assertBinEntryInput`
  (infrastructure.ts:68) validates shapes, then `performBinEntry`
  (bin-entry.ts:160–217) records allowed/denied + dust loss. It does **not**
  record a safety incident on denial, and does **not** append owner exposure.
  `performBinEntry` returns code `OK` when the gate allows even if the lot
  does not exist (recorded:false in data, 211–214; type declares
  `UNKNOWN_LOT` at 171 but never returns it — dead code path), whereas
  `bin_entry` rejects unknown lots outright. **Same physical act, three
  different settlements.**
- **Double exposure on bin_entry:** after the handler appends its guarded
  exposure, the dispatcher appends another for tool `bin_entry`
  (dispatcher.ts:218–258): `guarded = ppeFactor<1 || input.ppe===true ||
  input.guarded===true`. Caller-supplied `ppe:true`/`guarded:true` marks the
  dispatcher event guarded with zero stock (source-verified trust-boundary
  hole, contradicting the activation gate's "caller ppe cannot substitute",
  registry-work-order-activation.ts:510–522). Conversely without PPE and
  without the caller lie, the same entry yields one guarded + one unguarded
  confined_space event (multiplier up to ~3.1, owner-exposure.ts:112–135)
  despite all gates passing. Via storage path: zero events. Night owner roll
  consumes all events then clears the seam (labor-system.ts:472–507, 612).
- **Dust/fire loss (both paths):** `recordBinEntry` (bin-entry.ts:270–358)
  caps records at 40, ids `BIN-ENTRY-Y-D-seq` monotonic per day prefix
  (285–293); above risk 60, loss = 10% lot value + 2% qty, lot regraded
  `smoke_damaged`, losses/inventory balanced entry, `BIN_DUST_FIRE_LOSS`
  notice (314–356). `assertBinEntryState` (361) validates lot existence/
  day/risk and is called from `assertStateInvariants`
  (state/invariants.ts:205) — note this makes a *recorded entry for a lot
  later sold/removed* a next-tick invariant failure risk: entries reference
  lotIds that must still exist in inventory (370–372). The dispatcher
  rejects invariant-breaking handler results (1673–1690) with
  `INVARIANT_VIOLATION` — so selling a lot with retained bin entries can
  poison subsequent mutations until entries age out (40-cap FIFO). Source-
  verified design tension; severity Medium.
- IDs unique per (year,day,sequence) ✓; denied incident notice id
  `NOTICE-SAFETY-Y-D-incidents` monotonic ✓ (safety.ts:219).

## Gate summary

Exposed ✓ (one entry each) · Reachable ✓ · Executed ✓ (both handlers mutate) ·
Effective — gates auto-pass; dust loss effective · Observable — partial
(status read hides O₂/harness/observer; UNKNOWN_LOT inconsistent) · Settled —
divergent (incident/exposure only on one path) · Repeatable — entry spam:
each allowed bin_entry appends capped exposure (20/day cap,
owner-exposure.ts:44) and each denied costs 5,000c on one path only.
