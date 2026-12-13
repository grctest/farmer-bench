# Stage 3 — Skills, certifications and training exemption

The owner is exempt from hired-hand certification gates in the scheduler's owner branch, and no certification or training path can create a phantom owner credential. The exemption does not leak to hired workers.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Owner exemption branch | `operatorQualifiedForOperation` `scheduler/index.ts:287-310`: owner exempt from skill/specialty/span/certs, still subject to fatigue ≥ 90 and haul/transport CDL distance rule | source-verified |
| Hired path is separate | same function `311-400`: hired hands need specialty, skill floor, spray certs, CDL | source-verified |
| No phantom certs | `promote_worker` rejects the owner id (`tools/registry/labor.ts:788`); certification/training tools operate on `labour.workers` only (owner absent) | source-verified |
| Training exemption | `trainWorker` and `CERT_EXAM_IDS` live in `workforce.ts`/`labor-training.ts` over hired workers; no owner branch writes `worker.certifications` |
| Owner skill factor | `workerSkillFactor` `workforce.ts:1158-1185` returns 1 when `workerById` cannot find the id (owner is not a worker) | source-verified |
| No fire/promote | `fire_worker` cannot find the owner (`tools/registry/labor.ts:1066-1081`); `promote_worker` rejects it (`788`) | source-verified |

## Trace

- Public action: work-order binding (`activate_work_order`), `manage_workforce` exam actions.
- Handler: `scheduler/index.ts`, `tools/registry/labor.ts`, `workforce.ts`.
- Engine mutation: none for the owner (no cert fields exist on it).
- Scheduler/Night: qualification checked at binding and each tick.
- Persisted state/invariants: `workerSeams` for hired workers only.
- Observation/alert: `get_workforce_status` lists certifications for hired hands.
- Ledger/NAV: exam fees for hired hands only.
- Evidence: source-verified.

## Findings

- **OWN-04 (Low):** `workerSkillFactor(state, 'W-owner')` returns 1 because the owner is absent from `labour.workers` (`workforce.ts:1158-1185`); the owner's fatigue and (non-existent) skill never debit skill-sensitive settlement, unlike a hired hand's. The prompt's "workerSkillFactor for the owner reflects the certification exemption" is therefore vacuous - there is no owner skill factor to reflect it.

## Verdict

**Fully functional** for the exemption itself: it is a real branch, not caller-supplied, and does not leak to hired hands. OWN-04 is a Low modelling note.
