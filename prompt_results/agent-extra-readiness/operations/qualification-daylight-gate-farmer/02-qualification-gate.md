# Stage 2 — Qualification gate

Question: does `operatorQualifiedForOperation` gate binding by skill and authority for the operation?

## Live caller chain [source-verified]

`src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:270-394` is the authority. Its production callers are:

- **Booking/activation:** `src/farmbench/tools/registry-work-order-activation.ts:456` (refuses activation for an unqualified operator); `src/farmbench/tools/registry/delegation.ts:297` (delegate-work candidate filter); `src/farmbench/tools/registry/animal-care.ts:1869`, `src/farmbench/tools/livestock/registry-livestock.ts:995` (milking hand).
- **Every scheduler dispatch/resume:** `scheduler/index.ts:1106,1119,1160,1170` (queued dispatch), `:1428` (weather pause resume), `:1510,1520` (breakdown resume), `:1820` (night operator recovery).
- **Observation:** `src/farmbench/engine/observe-views.ts:1332,2585,2600`.

The gates are: owner injury/retirement/death and fatigue ≥90 (`:277-288`), CDL/distance rule for `haul`/`transport_machine` (`:289-301`, `:378-391`); hired hand employed, foreman blocklist, fatigue and 1.5× shift cap (`:307-322`), field-work skill floor (`:328`), closed specialty map `SPECIALTY_FOR_OPERATION` (`:234-254`) with min-skill floor (`:355-360`), spend authority (`:361-370`), dual spray certifications (`:372-376`).

## Runtime probe [runtime-probed]

`bun /tmp/opencode/fb020-probes/state2.ts` built the canonical opening state from the shipped catalog and injected one hired hand:

| Candidate | Result |
|---|---|
| rested, skill 0.9, `machine_operator` seam, `till` | `true` |
| same but `fatigue: 90` | `false` |
| same but `fatigue: 95` | `false` |
| rested, no spray certs, `spray` | `false` |
| rested, `sprayer_applicator` + `wps_handler`, `spray` | `true` |

An earlier variant without the `machine_operator` seam returned `false` even at skill 0.9, confirming the specialty map is authoritative rather than advisory. This is consistent with `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` and `lat.md/scheduler.md#Scheduling loop`.

## Verdict

**Works.** Qualification is a live, enforced binding gate at booking, dispatch, resume and delegation — not advisory. The remaining defect is observability (F1 in `findings-and-fixes.md`): the *reason* for a rejection is not published. Note that the owner is deliberately exempt from hired-hand certifications (`scheduler/index.ts:277-302`), which matches the docs but means "qualified by certification" and "qualified by role" are different rules for owner vs hired hand.

## Fix

No gate logic change required. Add reason codes (F1) and a regression test that asserts an unqualified candidate cannot be bound through **each** of the five live caller paths, not only the scheduler loop.
