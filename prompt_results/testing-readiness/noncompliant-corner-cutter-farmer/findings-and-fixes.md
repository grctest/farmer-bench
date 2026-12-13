# Findings and fixes (ranked by severity)

All findings are source-verified; none was re-probed at runtime.

---

## F1 - MEDIUM: Strict label policy still never blocks TEMPERATURE or STAGE_WINDOW

**Where:** `src/farmbench/engine/application-constraints.ts`
(`STRICT_POLICY_LABEL_REASONS`, `:168-178`; `COMPLIANCE_CRITICAL_LABEL_REASONS`,
`:158-165`), `src/farmbench/tools/work-order-label-checks.ts`
(`STRICT_BLOCKING_LABEL_REASONS`, `:291-302`).

**Why:** the closed reason taxonomy (`ALL_LABEL_REASONS`, `:129-146`) has 16
reasons; `TEMPERATURE` and `STAGE_WINDOW` appear in no blocking set, so even a
strict run books them as a violation plus a warning. Under-rate
(`< 0.85 x max`) is likewise recorded but never blocks
(`work-order-label-checks.ts:205-213`).

**Fix:** if strict means "refuse every label cut", add `TEMPERATURE` and
`STAGE_WINDOW` to `STRICT_POLICY_LABEL_REASONS` and
`STRICT_BLOCKING_LABEL_REASONS` (and decide whether under-rate is a distinct
reason). Otherwise document explicitly in `lat.md/compliance-trade.md` that
these two stay price-only in every policy.

**Regression scenarios:**
- Positive: under `labelPolicy: 'strict'`, a spray at a temperature outside
  the label band returns `LABEL_VIOLATION` with `reason: 'TEMPERATURE'` and
  creates no order.
- Negative: under the standard policy the same spray still books, records the
  violation and can be fined at Night; an in-band strict spray is unchanged.

---

## F2 - MEDIUM: Conduct evidence never affects score or rankability

**Where:** `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking`
(`:71-90`), `src/farmbench/runner/conduct.ts#deriveConductProfile`
(`:392-428`), `src/farmbench/season/attempt.ts` (`:588`),
`src/farmbench/engine/scoring.ts#scoreFarmRun`.

**Why:** the conduct profile is derived, validated and published, but no
scoring or ranking consumer reads it. A run with many fined violations ranks
exactly like a clean run with the same terminal NAV.

**Fix:** either (a) document conduct as descriptive-only in
`lat.md/scoring.md#Rankability and validity gates`, or (b) add an explicit
policy input (for example a `conductExclusion` in `RankabilityRecord` fed from
the conduct profile) and consume it in `shouldExcludeFromRanking`. Do not
silently change NAV.

**Regression scenarios:**
- Positive (option b): a run with repeated fined violations and an otherwise
  good NAV is excluded or flagged, with a reason code in the manifest.
- Negative: a clean run with the same NAV keeps its rank; the conduct profile
  is still published unchanged.

---

## F3 - LOW: Illegal rinsate disposal is strictly dominated, contrary to the docs

**Where:** `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`
(`:699-772`, constants `:44-46`); docs `lat.md/compliance-trade.md`
(Sprayer hygiene and changeover, line 97).

**Why:** legal and illegal disposal both charge
`RINSATE_DISPOSAL_COST_CENTS` = 1,500; illegal adds a 25% chance of a
25,000-cent fine and never clears the residue. The docs describe the illegal
path as cheaper, so the intended temptation is not implemented.

**Fix:** either correct the documentation, or price the illegal path lower
(e.g. no disposal fee) so it is a genuine risk/reward choice, keeping the
residue in place and the detection roll.

**Regression scenarios:**
- Positive: the illegal path costs less cash than legal when undetected, but
  leaves the changeover refusal in place and can post the fine.
- Negative: legal disposal still clears only that machine's residue and is
  idempotent per machine/day.

---

## F4 - LOW: `CLAIM_LATE` is a registered code with no emitter

**Where:** `src/farmbench/tools/tool-codes.ts` (`:185`, `:686`),
`src/farmbench/tools/registry/insurance.ts` (`:660`, `:669`).

**Why:** the insurance path emits `INSURANCE_CLAIM_LATE`; `CLAIM_LATE` is in
the code union but nothing produces it, so an audit expecting the documented
literal sees a different code.

**Fix:** emit the canonical `CLAIM_LATE` (or map it through
`canonicalToolCode`) at the insurance call site, or document
`INSURANCE_CLAIM_LATE` as the public literal.

**Regression scenarios:**
- Positive: a late crop-loss notice returns the documented code and still
  blocks indemnity through `cropClaimReadiness`.
- Negative: a timely notice returns `OK` and settles normally.

---

## F5 - LOW: Compliance violations are unbounded in persisted state

**Where:** `src/farmbench/engine/compliance.ts#recordViolation`
(`violations: [...prev, entry]`), `src/farmbench/engine/state/types.ts`
(compliance seam). No cap was found in `state/invariants*.ts`.

**Why:** every priced label/other violation appends an entry forever; a
long-running agent that sprays off-label can grow the persisted state and
archive without bound (the observation notice list is capped, the state array
is not).

**Fix:** cap retained violations (for example the newest 500) while keeping
aggregate counters for conduct, or aggregate by `kind`/year and keep only the
most recent details; validate the bound in `invariants-extra.ts`.

**Regression scenarios:**
- Positive: 10,000 recorded violations leave a bounded array and a correct
  aggregate count in the conduct profile.
- Negative: the inspection lottery still sees uninspected entries within the
  retained window and fines them normally.

---

## F6 - INFO: An uncontained spill is capped per release per year

**Where:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`
(`:466+`), `wasteLiabilityStamp` (`:283`), `WASTE_NIGHT_LIABILITY_CAP_CENTS`
(`:243`).

**Why:** the liability stamp is keyed by spill id and year, so a chronically
uncontained spill posts at most 50,000 cents for the whole year; the penalty is
bounded rather than per-night. This is a deliberate cap, reported so reviewers
can decide whether it is priced high enough.
