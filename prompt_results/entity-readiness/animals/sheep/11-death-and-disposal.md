# Stage 11 — Death, disposal and disease failure

**Verdict: functional for the disposal and sale gates; the copper "exactly once" guarantee is weakened by SHEEP-08.**

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Nightly mortality is settled by `settleMortality` with integer head loss and carried debt | source-verified | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `livestock-tick.ts:1555-1581` |
| Head and book value are removed together on loss (`removeHeadAndValue`, mortality write-down) | source-verified | `src/farmbench/engine/livestock-value.ts`; `livestock-health.ts:340-346` |
| Copper poisoning removes head, scales herd value to survivors and marks dead individuals | source-verified | `src/farmbench/engine/livestock-nutrition.ts:781-903` |
| A dead animal is refused at every sale outlet | source-verified | `livestock-sale-gate.ts:668-685`; `registry-livestock.ts:2849-2870`; code `DEADSTOCK_NOT_SALEABLE` |
| Undisposed dead stock compounds toward a cap and raises outbreak risk | source-verified | `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`; `#DISPOSAL_COMPOUND_CAP_CENTS`; `#DISPOSAL_COMPOUND_PATHOGEN` |
| A paid disposal retires the dead rows so the deadstock gate clears | source-verified | `lat.md/livestock-systems.md` §Welfare and husbandry; `src/farmbench/tools/registry/animal-care.ts` dispose path |
| Disease can end a ewe through health, clinical sickness and the `lame_ewe` cull class | source-verified | `livestock-health.ts:37-97`; `livestock-cohorts.ts:1679-1712` |
| Invariants bound herd reserves and health | source-verified | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` |
| Copper death/withdrawal suite | committed-artifact | `tests/unit/engine/chunk-t6-copper.test.ts`; `tests/unit/engine/copper-herd-projection.test.ts` |

## End-to-end trace

- **Exposed.** `manage_livestock action:depopulate`, `husbandry_task task:dispose`, `manage_predation disposal` (when the seam exists), `cull_livestock`.
- **Reachable.** A herd with dead stock or disease; cash for disposal.
- **Executed.** Night mortality → head/value removal → dead individual rows / death movement → disposal task or renderer → gate clears.
- **Effective.** A dead animal cannot be sold or counted in saleable output; an undisposed carcass raises disease introduction risk.
- **Observable and recoverable.** `DEADSTOCK_NOT_SALEABLE` names disposal, the compounding preview and pathogen risk are published.
- **Settled and durable.** Death movements and write-offs post through the shared ledger; a retry cannot double-post a disposal once-key.
- **Repeatable and economical.** Each new death opens a new disposal duty.

## Findings

- **SHEEP-08 (Medium) crosses into this stage:** the nightly copper dose can apply again on a later day from the same mineral reserve, so a copper-toxicity event is not guaranteed exactly once. It is stamped once per lot/year/day, so a same-day replay is safe, but a new day re-applies mortality, health loss and a fresh 112-tick withdrawal with no new dose or vet charge.
- **SHEEP-01 (High) also lands here:** the 2,190-day normal lifespan is advisory only because the flock never acquires an age, so a ewe can never die of old age through the cull class.

### Verified safe failures

- A fatal event removes head and books the write-off through the same ledger path; a sale of the remaining head re-quotes from the reduced herd.
- The sale gate checks clinical sickness, quarantine, material-vector episodes, withdrawal and deadstock in a fixed order, and a refusal leaves cash and head unchanged (the evasion fine is the only posting, and it is once-keyed).
- A dead individual in a mixed flock yields `DEADSTOCK_NOT_SALEABLE` for a whole-herd sale; partial sales must scope to live ids and are checked against the tracked ids.
