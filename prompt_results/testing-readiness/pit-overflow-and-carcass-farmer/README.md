# Testing prompt: The pit-overflow and carcass farmer

Audit of `prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md` against
the current tree. Re-derived on 2026-12-29 with fixed-seed (`seed = 1`) runtime
probes plus static anchor verification. No live model provider was invoked.

## Verdict

**Verified with findings** — all five waste-accumulation mechanics work on the
current tree at seed 1:

- Daily manure mass accrues from real herd state and fills the store on the Night tick.
- Crossing capacity posts one overflow fine (`12,000c` for a pit) and does not re-charge
  until the facility drops below 90% fill.
- Mass conservation rejects a 10 kg double-debit and a 10 kg mass mint, and hauling
  conserves mass.
- Carcass compounding grows geometrically per missed deadline, is idempotent per Night,
  and seeds the `enteric` filth-route outbreak.
- Uncollected carcasses raise `predationIntroductionMultiplier` (+0.02 each) and feed
  the disease-introduction path.
- Observation warns before overflow (`manure:full:*`, `manure:unsafe_freeboard:*`,
  `daysToFull`, and `MANURE_OVERFLOW` mapped to `manage_manure`).

No silent free-accumulation exploit was found in physics or invariants. Three
low-severity hardening gaps and one medium economic design note are recorded in
[findings-and-fixes.md](findings-and-fixes.md).

**Implementation update (2026-12-31): enforced.** All five findings are
implemented and verified — see the Implementation status section of
[findings-and-fixes.md](findings-and-fixes.md). The pit now charges an ongoing
per-kilogram overflow duty on every Night it clamps; mass conservation fails
closed on a missing ledger and on sub-kilogram drift; persisted `MANURE_OVERFLOW`
notices carry `enablingTool: 'manage_manure'`; and uncollected carcasses raise
`predationIntroductionMultiplier` even on herds without the predation seam. No
finding remains open or blocked.

## Evidence summary

| Path | Result | Evidence class |
|---|---|---|
| Daily accrual + overflow charge | 15 kg/day filled; one 12,000c fine on day 2; no repeat days 3–8 | `runtime-probed` |
| Mass conservation | 10 kg debit/mint rejected (`manure storage mass is not conserved`); haul codes correct | `runtime-probed` |
| Carcass compounding | 3,375 → 5,063 → 7,594c; same-night replay 0c; 2/12 seeds outbreak `enteric` | `runtime-probed` |
| Predation coupling | multiplier 1 → 1.02 (1 carcass) → 1.06 (3 carcasses) | `runtime-probed` |
| Observation warning | pre-fill `daysToFull: 1` and `manure:full` alert; notice enabling tool projected | `runtime-probed` |
| Source anchors | 9/9 resolve, exported, and appear beyond declaration | `source-verified` |

## Report contents

- [01-pit-fill-and-overflow.md](01-pit-fill-and-overflow.md)
- [02-mass-conservation.md](02-mass-conservation.md)
- [03-carcass-compounding-and-predation.md](03-carcass-compounding-and-predation.md)
- [04-observation-warning.md](04-observation-warning.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Probes

- [probes/probe-pit-overflow.seed1.ts](probes/probe-pit-overflow.seed1.ts) —
  accrual, overflow, haul, carcass compounding, predation coupling, observation.
- [probes/probe-invariants-dispatcher.seed1.ts](probes/probe-invariants-dispatcher.seed1.ts) —
  sensitive invariant tamper, dispatcher tool path, enteric seed sweep.

## Method

- Runtime probes run against the local engine/dispatcher at `seed = 1`; the enteric
  sweep covers seeds 1–12. No provider call.
- Static verification resolves every cited `src/...ts#symbol` and `lat.md/...` anchor.
- Evidence classes: `runtime-probed` and `source-verified`; no unrun claims are made.

