# Stage 4 — Drench decisions

## Intended behavior

`lat.md/livestock-systems.md#Herd-work days` says `runDrenchDecision` reuses
`drenchEfficacy` and `recordTreatment` with a compounding resistance accumulator.
`lat.md/compliance-trade.md#Application label checks` and
`lat.md/livestock-systems.md#Disease and health` frame treatment recording and
withdrawal as real sale gates. `drenchEfficacy` itself is specified in
`src/farmbench/engine/livestock-husbandry.ts:531-572`: a fresh FEC (>= 200 within
`FEC_VALID_DAYS = 60`, `:437`) with a rotated product clears the burden at 0.95 efficacy;
repeating the same product without refugia selects resistance. The companion parasite
handler shows the intended wiring — FEC and last product come from herd state
(`src/farmbench/tools/livestock/registry-livestock-parasites.ts:117-133`).

## What works now

- The action is exposed, takes product/FEC arguments, and settles real state:
  `runDrenchDecision` marks the session complete, stores a resistance accumulator and
  appends a `recordTreatment` record with a 56-tick withdrawal
  (`src/farmbench/engine/herd-work.ts:229-301`; tool case at
  `src/farmbench/tools/registry/herd-work.ts:89-110`). Probe: both drenches returned
  `OK`, `withdrawalTicks: 56` and the residue-tested product list; two treatment records
  were appended to `herd.treatments`. This is real mutation and a real withdrawal
  consequence (`src/farmbench/engine/livestock-health.ts:32-59`, `:88-116`).
- `recordTreatment` validates inputs and `drenchEfficacy` is a genuine shared helper —
  the bug is in the call site, not the helper.

## What is broken or missing now

- **HW-1 (High). FEC direction and product rotation are inert.**
  `runDrenchDecision` calls (`:246-252`):
  `drenchEfficacy({ daysSinceFec, fecEpg, product, lastDrenchProduct: product, refugiaShare: 0.1 })`.
  Because `lastDrenchProduct` is hard-coded equal to `product`, `rotated` is always false
  in `drenchEfficacy` (`src/farmbench/engine/livestock-husbandry.ts:542-544`). The
  `targeted && rotated` branch that returns efficacy 0.95 "burden cleared" (`:549-555`)
  is unreachable, and `targeted` (hence `fecEpg`/`daysSinceFec`) never affects the result:
  both fresh-FEC and stale-FEC calls take the `!rotated` branch (`:556-564`) and return
  efficacy 0.6. Probe: `fecEpg=400, daysSinceFec=4, wormer` and
  `fecEpg=0, daysSinceFec=200, ivermectin` produced byte-identical result data and the
  same resistance step. Nothing in the drench path clears a parasite or disease state —
  only session, resistance and treatments are mutated — so the treatment is a
  withdrawal-period cost with no health payoff.
- **HW-2 (High). Resistance accumulator punishes correct management and is cosmetic.**
  `nextResistance` adds 0.05 whenever `outcome.resistanceRisk || outcome.efficacy < 0.8`
  (`:260-265`). Since efficacy is forced to 0.6, every drench adds at least 0.05 even for
  a perfectly targeted, rotated-looking treatment. Probe: resistance went 0 → 0.05 →
  0.10. The accumulator is read only to compute the next value and shown only by
  `manage_herd_work status` (`src/farmbench/tools/registry/herd-work.ts:111-125`); no
  disease, efficacy or economic path consumes it, so "resistance awareness" cannot
  change an outcome.
- **HW-5 (Medium).** FEC is caller-supplied, not read from the herd. The tool defaults
  `fecEpg` to 0 and `daysSinceFec` to 99 (`src/farmbench/tools/registry/herd-work.ts:92-93`),
  and `runDrenchDecision` never reads `herd.parasiteProgramme`, which the FEC diagnostic
  writes (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:58-94`). The
  agent must transcribe an FEC result by hand, and because of HW-1 the transcription
  cannot matter.
- **HW-4 (Medium).** The result only exposes `id`, `costCents`, `withdrawalTicks` and
  `residueTestedProducts` (`src/farmbench/engine/herd-work.ts:294-299`). It discards
  `outcome.efficacy`, `outcome.resistanceRisk` and `outcome.note`, so the agent cannot
  tell whether the drench worked or why resistance moved.
- **HW-6 (Medium).** Treatment ids collide. `recordTreatment` builds
  `TRT-${groupId}-${startedTick}` (`src/farmbench/engine/livestock-health.ts:52`), and two
  drenches in the same phase share `startedTick`. Probe: both records were
  `TRT-H-001-1`, so distinct courses are indistinguishable by id.
- **HW-8 (Low).** No species or product validation: `product` is any non-empty string and
  there is no species gate. Probe: a `layer` herd was drenched with arbitrary product
  strings. The shared product rules exist (`TreatmentProductRule`,
  `src/farmbench/engine/livestock-husbandry.ts:574-584`) but are not used here.

## Exact fixes

1. Replace the hard-coded call at `src/farmbench/engine/herd-work.ts:246-252` with values
   derived from `herd.parasiteProgramme`: pass `lastDrenchProduct:
   herd.parasiteProgramme?.drenchPlanId ?? null`, `fecEpg: herd.parasiteProgramme?.fecEpg
   ?? null` and a computed `daysSinceFec` from `lastFecYearIndex`/`lastFecDay` (as in
   `src/farmbench/tools/livestock/registry-livestock-parasites.ts:117-133`). Keep
   caller overrides only as explicit, labelled overrides, never as the default.
2. Feed `outcome.efficacy` into a real state change: reduce or clear a stored parasite
   burden / disease severity on the herd, and make subsequent disease progression read
   it. Make `nextResistance` use `outcome.resistanceRisk` and allow a rotated targeted
   drench to hold or reduce resistance; consume the accumulator in the efficacy of the
   next drench so resistance has teeth.
3. Add `efficacy`, `resistanceRisk`, `note`, `product` and `nextResistance` to the
   `data` returned at `src/farmbench/engine/herd-work.ts:294-299`.
4. Include `sessionId` or a sequence in the treatment id at
   `src/farmbench/engine/livestock-health.ts:52` (or pass a unique id from
   `runDrenchDecision`) so same-tick courses do not collide.
5. Validate `product` against `species` using the existing treatment product rules at
   `src/farmbench/engine/livestock-husbandry.ts:574-584` before recording; reject unknown
   or off-species products with `VALIDATION_ERROR`.
