# Findings and fixes — dead-stock-disposal (69)

Ranked Critical > High > Medium > Low. All **source-verified** unless marked.
DS-01/DS-02 confirmed in substance (not re-opened wholesale); DS-03 gate is
stale (stage 4) with a Low disclosure residual; DS-04 confirmed and extended.

## DS-G1 (High) — Head-blind pairing and flat charge: one duty clears a batched mass-mortality movement

**Evidence.** Tick writes one death movement per Night with `head=deaths`
(`engine/livestock-tick.ts:1785-1796`). `pairedDisposalClear`
(`engine/care.ts:725-744`), `staleDisposalClock`
(`engine/livestock-husbandry.ts:1562-1594`), `uncollectedCarcassCount`
(`engine/predation.ts:184-193`) and `disposalCompoundCharge` (1645-1662)
never read `movement.head`: one disposal duty clears the whole batched
movement, and the nightly fine depends only on days-late.

**Exact fix.** Make pairing head-aware: expand death movements into
per-head ordinal slots (or carry `remainingHead` per movement) in
`pairedDisposalClear` consumers; scale `disposalCompoundCharge` by
outstanding head (e.g. base per head with the existing per-herd cap retained
as a ceiling, published in the result). Settlement keys already use movement
ids — key the charge per movement and multiply by its remaining head.

**Proposed regressions.**
- Positive: Night death movement head=10, one dispose duty next day →
  9 head remain outstanding; preview/compounding still DUE with head-scaled charge.
- Negative: ten duties over following days → fully cleared; no further charge;
  head=1 movement clears with exactly one duty (legacy behaviour preserved).

## DS-G4 (High) — Same act, two prices and two risk factors by door; husbandry render strictly dominated

**Evidence.** Husbandry timely render = 2500 spec (`engine/care.ts:128-133`)
+ 5000 method (`animal-care.ts:700-706`) = 7500c, factor 1.0 because no seam
is set (`predation.ts:827-829` returns 1 unregistered). Predation render =
1800c with disease factor 0.75 (`predation.ts:145-150,541-562`); compost
4000/400c and bury 600c (predation only) with/without the husbandry door’s
fresh-bedding gate (animal-care:673-691 vs none).

**Exact fix.** Single disposal authority: make `husbandry_task task=dispose`
delegate to `chooseDisposalMethod` (map `renderer→render`) after the care
record, deleting the duplicated 5000/1500 constants; unify costs in
`DISPOSAL_METHODS`; apply the compost fresh-bedding gate inside
`chooseDisposalMethod` for both doors; persist last method on the herd
(read by `predationIntroductionMultiplier` even when `predation` is
undefined) with per-disposal expiry (e.g. factor applies while uncollected>0
or 7 days, then decays to 1). Keep bury savings explicit in both doors or
remove bury — do not leave a registration-gated price cliff.

**Proposed regressions.**
- Positive: same herd/state via either door, method=render → identical
  total cost, identical duty ordinal, identical disease factor next Night.
- Negative: compost without bedding ≤30d → `COMPOST_COLD` on **both** doors,
  no posting/duty from either; no-method legacy herds keep factor 1.0.

## DS-G2 (Medium) — Same-day pairing split; observation collapses deaths and over-claims disposal

**Evidence.** `pairedDisposalClear` requires disposal ordinal `> death`
(`care.ts:736`); observation slice uses `>=` on the **latest** death only
(`observe-views.ts:1081-1087`) with bare `enablingTool:'manage_livestock'`
(1102). Daytime deaths disposed same-day: compounding/preview say DUE,
observation says disposed.

**Exact fix.** Pair on (ordinal, phase/tick): carry `clock.ticks`/phase in
death and dispose ordinals (care records already store phase) and clear when
dispose tick ≥ death tick. Observation: emit one row per outstanding death
movement (or paired remaining count + oldest), `disposed` from the same
paired result, enabling tool `husbandry_task task=dispose`.

**Proposed regressions.**
- Positive: assist-lost calf morning, dispose afternoon same day → paired
  cleared on all surfaces (observation, preview, predation gate agree).
- Negative: dispose morning, death afternoon same day → not paired (dispose
  cannot pre-clear a future death); observation disposed=false.

## DS-G5 (Medium) — Disposal proof evaporates at the 20-care-task cap; same-ordinal settlement-key collapse

**Evidence.** Proof lives in `recentTasks` sliced to 20 (`care.ts:169,579`)
while death movements persist to 256; preview/gate/waste-count consumers
re-derive “undisposed” from the truncated list. Settlement keys map ordinal
→ first matching movement id (`livestock-husbandry.ts:1693-1701`), collapsing
same-day movements; key store caps at 512 (1771-1773).

**Exact fix.** Persist disposed movement ids on the herd (bounded like
`disposalCompoundedMovementIds`, e.g. `disposedMovementIds` ≤256) written by
both dispose doors via the pairing result; consumers read that set first and
fall back to care ordinals for legacy state. Key settlement by movement id
directly (iterate remaining movements, not ordinals).

**Proposed regressions.**
- Positive: dispose a death, then record 25 unrelated care tasks → preview
  still clear, waste inspection does not re-add dead_stock.
- Negative: legacy herd with care-only proof migrates on first read/sync —
  no double-charge for already-settled movement ids.

## DS-G7 (Medium) — Two Night inspection chargers, three pairing semantics, no preview (DS-04 extended)

**Evidence.** Waste tick charges sampled duties incl. dead_stock via
count comparison `disposes >= deaths.length` (`waste-system.ts:642-659,662-679`);
automation pass charges spill/collection liability with run seed and never
dead_stock (`automation.ts:407-495`). Both live in Night
(`lending-night.ts:181`; `scheduler/index.ts:2041` → `automation.ts:513`).
`get_waste_status` previews collection only (`operations.ts:82-162`).

**Exact fix.** One inspection authority: keep the waste-tick pass (it owns
dead_stock), delete/neutralise the automation pass’s money posting (leave
its notice as preview-only or fold spill liability into the waste outcome
with one seed + one `waste_inspection:<y>:<d>:<duty>` stamp). Replace count
comparison with the paired result (DS-G5 set). Publish a preview in
`get_waste_status`: `{deadStockOverdue, deadlineHours, sampledMissedPreview}`
derived from the same outcome function with tomorrow’s deterministic seed
labelled as preview-only (no posting).

**Proposed regressions.**
- Positive: uncontained spill + overdue dead stock → exactly one inspection
  posting set that Night (duty + liability, no duplicates), one notice id.
- Negative: sampled-out dead_stock (seeded) → preview shows overdue/disposed
  state but zero inspection charge that Night; clean farm → no preview alarm.

## DS-G9 (Medium) — Husbandry dispose affordability check excludes method + late-fine legs

**Evidence.** Handler checks `spec.costCents + wage` only
(`animal-care.ts:480-487`); method (5000/1500) and late fine (15000) post
afterwards via `payCost` with no balance guard (`:180-199,692-726`), unlike
predation door (`predation.ts:542-544`).

**Exact fix.** Compute disposal clock + method + projected late fine before
the affordability check (clock already computed from prior state at
646-662 — move it above payment), include all legs in `totalCostCents`, and
return `INSUFFICIENT_FUNDS` with the itemised total before any
`recordCareTask`/posting.

**Proposed regressions.**
- Positive: cash exactly covers spec+method+fine → OK, cash ends ≥0, result
  total equals ledger debits.
- Negative: cash covers spec only, late death → `INSUFFICIENT_FUNDS`, no
  care record, no postings, death still outstanding for a funded retry.

## DS-G6 (Medium, cross-ref 67 CN-G3b) — Copper deaths invisible to disposal clocks

**Evidence.** `applyCopperPoisoning` reduces head/value with no death
movement on either path (67 stage 4: handler followups:723-724; nightly
nutrition:758-882). Disposal pairing keys on death movements only.

**Exact fix.** Owner: 67 fix CN-G3b — append `kind:'death'` movements for
copper `deathsHead` in both paths; disposal consumers then see them without
further change. (Filed here so the disposal persona’s “every mortality”
claim is not overstated; do not duplicate the patch.)

**Proposed regressions.**
- Positive: copper dose killing 3 sheep → death movement head=3 outstanding
  until disposed; compounding/disposal applies as for tick deaths.
- Negative: clean sheep-mineral dose → no movement, no disposal clock entry.

## DS-G8 (Low) — Disclosure drift: dead gate field, “would-be” preview, fixed 2-day deadline, severity-blind husbandry clock

**Evidence.** `enableDisposalCompounding` declaration only
(`livestock-husbandry.ts:54`, grep 1 hit); lifecycle comment “realism-gated
inside” stale (`lifecycle-night.ts:46`); preview fixed
`deadlineDays:2` (husbandry:1617,1627) vs severity deadline (1586);
husbandry `disposalClock` called without severity → always 48h
(animal-care:658-662).

**Exact fix.** Delete the dead field (or wire it as a published
`compoundingActive:true` read); rename preview fields to
`chargeCentsIfUndisposedTonight`/`active:true` (keep old keys as deprecated
aliases one release); report the severity-scaled deadline in preview; pass
herd health/disease severity into `disposalClock` from the handler.

**Proposed regressions.**
- Positive: severity-1.0 herd → preview deadlineDays=3, husbandry late fine
  fires at the same deadline as stale clock.
- Negative: healthy herd (severity 0.5 default) → 48h everywhere; no surface
  claims standard-ruleset neutrality.
