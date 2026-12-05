# Findings and fixes — colostrum-neonatal (67)

Ranked Critical > High > Medium > Low. Every finding is **source-verified**
unless marked unverified; runtime success is never claimed. Resolved prompt-note
items (CN-A/B/C/E/F) are not re-report­ed as open.

## CN-D (Medium, prompt-note still-open — CONFIRMED at current owner)

**Evidence.** `giveColostrum` consumes only the free birth-minted reserve;
`colostrumFollowup` (`tools/livestock/registry-livestock-followups.ts:855-909`)
patches herd + chain-audit only. Grep of the handler body: no
`postLedgerEntry`, no inventory lot read/write. `recordHerdBirth`
(`engine/livestock-nutrition.ts:407-428`) mints `reserveL` with no lot/cash leg.

**Exact fix.** In `colostrumFollowup`, price litres used at a published
replacer rate (new constant beside `COLOSTRUM_LITRES_PER_CALF`, e.g.
`COLOSTRUM_REPLACER_CENTS_PER_LITRE` in `livestock-nutrition.ts`), post
`postLedgerEntry(debit veterinary/feed, credit cash)` once per call for
`litresUsed × rate` (integer cents, skip when 0), sync
`finance.cashCents = accountBalanceCents(ledger,'cash')`, and return
`costCents`. Reject `INSUFFICIENT_FUNDS` before mutating when cash < cost.
Longer-term: debit a `colostrum-replacer` inventory lot when present.

**Proposed regressions.**
- Positive: fixed-seed herd, reserve 4L, cash ≥ cost → `give_colostrum calves=2`
  posts exactly one balanced entry, cash drops by `4×rate`, reserve 0, fed 2.
- Negative: cash < cost → `INSUFFICIENT_FUNDS`, reserve/fed unchanged, no posting.

## CN-G1 (Medium) — Caller-controlled litresPerCalf + repeat-call overfeeding

**Evidence.** Handler forwards caller `litresPerCalf` (followups:869-871);
engine floors at 0.1 vs published 2 (nutrition:463-466). Per-call cap is
`newborns`, not remaining unfed (459-462); `calvesFed` accumulates per call.

**Exact fix.** In `giveColostrum` ignore caller `litresPerCalf` (always
`COLOSTRUM_LITRES_PER_CALF`; handler echoes it in `ignoredArgs` when supplied);
cap `calves` at `max(0, newborns - calvesFed)` and, when that is 0 with a
window open, return `allowed:true` zero-use with reason `already fed` instead
of counting missed again. Clamp `calvesMissed` additions to the same remainder.

**Proposed regressions.**
- Positive: newborns=2, reserve=4L, call `litresPerCalf=0.1, calves=2` →
  litresUsed=4, fed=2, cost per CN-D at 2L/calf.
- Negative/repeat: second identical call → fed stays 2, missed stays 0,
  reserve unchanged, no second posting.

## CN-G3 (Medium) — Nightly copper: unbilled vet fee, no death movement; bag-assuming alert

**Evidence.** (a) `applyNightlyCopperDose` (nutrition:909-961) returns herd
only; tick comment asserts handler billing (tick:1874-1877). (b) Neither copper
path appends a death movement (followups:723-724; nutrition:758-882).
(c) `observe-alerts.ts:2784-2801` dose-sizes `mineral-mix` from
`herd.minerals.inventoryKg` unconditionally.

**Exact fix.** (a) Return optional `vetCostCents` from
`applyNightlyCopperDose`; in `livestock-tick.ts` copper block post the balanced
veterinary/cash entry once per applied dose (keyed by the existing dose stamp)
and sync cash — or bill in `applyCopperPoisoning` caller-side consistently.
(b) Append `kind:'death', head:deathsHead` movement in both copper paths
(handler followups branch; tick after `copperDose`). (c) In observe-alerts,
only run the unconditional alert when inventory actually holds a
`mineral-mix` lot (reuse the 2805-2811 lot check) and dose-size from that lot.

**Proposed regressions.**
- Positive: sheep herd fed via feed lot only → Night applies poisoning, one vet
  posting, death movement head = deathsHead, disposal clock (69) sees it.
- Negative: sheep on `sheep-mineral` reserve with no mineral-mix lot → no
  copper alert, no posting, no movement.

## CN-G6 (Medium) — Assist-birth banks colostrum newborn for a lost calf; early full-value delivery

**Evidence.** Assist passes `COLOSTRUM_LITRES_PER_CALF` unconditionally
(husbandry:855-872); tick passes 0 on loss (tick:1801-1803). Assist window is
`gestation-7` with no prematurity term (husbandry:766-780); manual
`parturition` has no dystocia roll (1480-1504).

**Exact fix.** In `assistBirthLivestock` pass
`calfLost ? 0 : COLOSTRUM_LITRES_PER_CALF` to `recordHerdBirth`. Add a
prematurity factor: within the 7-day assist window scale newborn viability
(e.g. loss probability from `dystociaRisk` + days-early) or restrict assist to
`daysBred >= gestationDays` and route early cases to a priced `NOT_DUE` with
`dueInDays` like parturition. Apply the same `dystociaAtCalving` roll in
`parturitionLivestock` before crediting the litter.

**Proposed regressions.**
- Positive: seeded jack-loss case → death movement, `newborns` unchanged,
  reserve unchanged, code `DYSTOCIA_LOSS`.
- Negative: assist at `gestation-7` → either `NOT_DUE` (no head/ledger change)
  or documented prematurity outcome — never a silent full-value calf.

## CN-G5 (Medium) — Mineral consumption posts no expense leg

**Evidence.** Stage 3: lot quantity/value reduced, no ledger entry in clean
branch (followups:658-667,780-806).

**Exact fix.** In `mineralsFollowup` post one balanced entry for the consumed
lot value (debit `feed`, credit `inventory`) using the already-computed
`valueCents`, in both clean and poisoned branches; keep cash unchanged
(credit is inventory, not cash).

**Proposed regressions.**
- Positive: dose 10kg from a lot worth 300c/kg → one posting 3000c
  feed/inventory, lot −10kg, trial balance unchanged.
- Negative: insufficient lot → `INSUFFICIENT_INVENTORY`, no posting, reserve unchanged.

## CN-G2 (Low) — Same-day second birth undercounts newborns; stale reserve after year roll

**Evidence.** `recordHerdBirth:415-426` (`sameBirth` adds reserve, not
newborns); `resetColostrumForYear:390-404` retains `reserveL`.

**Exact fix.** Always add `round(litres/COLOSTRUM_LITRES_PER_CALF)` to
`newborns` (drop the `sameBirth` term), and zero `reserveL` in
`resetColostrumForYear` when rolled over. Add invariant in
`invariants-livestock.ts` colostrum block: `calvesFed + calvesMissed <=
newborns + lastBirthLitter` only after the first feeding semantics are locked —
at minimum assert `calvesFed <= max(newborns, fedBeforeReset)`… simpler:
assert non-negative (already) plus `reserveL <= newborns*20` sanity bound is
**not** proposed; keep fix to the two writer lines.

**Proposed regressions.**
- Positive: two litters same day (1+2) → newborns=3, reserve=6L.
- Negative: birth year rollover with 3L stale reserve → status reserve 0,
  window closed, counts 0.

## CN-G4 (Low) — Disclosure inconsistencies (reserve-gated herd alert; sire-known dystocia alert)

**Evidence.** `foundation.ts:475-485` (reserve>0 gate) vs
`observe-alerts.ts:2755-2767` (no gate); `foundation.ts:487-498` (bred &&
sire unknown only).

**Exact fix.** Drop the `reserveL > 0` condition in the foundation alert
(message already states reserve); fire `CALVING_RISK` for any bred herd using
`dystociaRisk.severity` (sire-known herds included, message from
`dystociaRisk.reasons`).

**Proposed regressions.**
- Positive: newborns unfed, reserve 0 → both surfaces alert `give_colostrum`.
- Negative: sire-known bred herd, severity watch → alert present with
  `requires:'assist_birth'`; open herd → no alert on either surface.
