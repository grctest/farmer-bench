# Stage 12 - Profit, invariants, repeatability, and proving the predation seam

**Status: Not verifiable economically; the predation seam is source-verified.**

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| `predationRisk` reads assigned dogs | Night | `predation.ts#predationRisk` -> `#assignedGuardianReduction` -> `state.livestock` dog herds | `guardianHerdIds` | risk band | kill probability | source-verified |
| Dog deterrence is freshness/health/siting bounded | chores | `species-husbandry.ts#guardianWalkReduction` (0.55 ceiling, 30-day freshness, health floor, yard siting) | walk stamp, siting | alerts | 0..0.55 per dog | source-verified |
| Assignment validates the dog | `manage_predation action=assign_guardian` | `predation.ts#assignGuardian` (`NOT_A_GUARDIAN_DOG`, `GUARDIAN_NOT_LIVE`, `GUARDIAN_UNHEALTHY`, `GUARDIAN_WALK_STALE`, cap 4) | `guardianHerdIds` | result | none | source-verified |
| `installPredatorControl` does not register a guardian | `manage_predation action=install_control` | `predation.ts#installPredatorControl` + `PREDATOR_CONTROLS` (no guardian_dog); the brief's path is stale | controls | result | cost | source-verified |
| Reduction reaches the protected herd's mortality and ledger | Night | kill draw -> death movement -> `settleMortality` write-off; predation loss priced in the tick | movement, head, value | notices | ledger | source-verified |
| Dead/unworked dog weakens the effect | as above | head/health/freshness factors | n/a | n/a | n/a | source-verified |
| 4 dogs combine multiplicatively | Night | `1-(1-r)^n` in `assignedGuardianReduction` (4 x 0.55 -> 0.959) | n/a | n/a | n/a | source-verified |
| Cost carry | purchase, chores, feed | 40,000 c/head, 800 c/walk, 0.5 kg feed + 4 L water/day | ledger | n/a | expense | source-verified |
| Fixed-seed paired proof | n/a | not run | n/a | n/a | n/a | not established |

## Trace

The seam is real. A protected herd with a predation seam lists dog herd ids. Each Night, `predationRisk` multiplies the base predator pressure by `(1 - controls)(1 - guardians)`; each dog contributes `0.55 x freshness x head x health` (zero when the yard is unsecured, unsheltered or water-stale). The resulting probability drives a seeded kill/injury draw whose kill appends a death movement and writes the herd value down. A dead, ill, stale-walked or badly sited dog contributes zero, and `assignGuardian` refuses such a dog in the first place.

## Economic reading (arithmetic, not a run)

The guardian pays only when avoided predation value exceeds its carry. For sheep a fox kill is 1 head/night; at ~25,000 c/head a single avoided kill covers a 40,000 c dog in under two seasons, while 4 dogs (160,000 c) need ~7 avoided kills across the year plus walks and feed. For low-value or low-risk herds the dog can easily cost more than it saves. This is a sensitivity sketch on catalog values, not a seed result; the design claim (direction of effect) is source-verified, the magnitude is not.

## Findings

- **GD-09 (Low, evidence gap):** no fixed-seed zero-dog vs 1-4-dog paired comparison is committed, so the magnitude claim is unproven. Fix: add a guardian-dog lens to the reference harness (same opening, same predator pressure, dog count as the counterfactual). Positive: a published avoided-loss delta. Negative: the no-op seed is unchanged.

## Verdict

Technical support: **partial** (the protective seam works in source; the no-sale identity fails at auction). Economic viability: **not verified** - do not infer it from the 40,000 c price or one seed.
