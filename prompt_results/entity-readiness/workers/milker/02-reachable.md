# Stage 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Skill floor enforced at assignment | `setWorkerSpecialty` returns `SKILL_TOO_LOW` below `WORKER_SPECIALTIES[specialty].minSkill` (`workforce.ts:1002-1004`); `manage_workforce hire` reuses priced `hire_worker` then assigns (`registry/workforce.ts:53-90`) | source-verified |
| Hire skill bounded and banded | `hire_worker` requires skill 0.3–2.0 and a published catalog band (`registry/labor.ts:425-486`); no caller can declare certifications (`:499-510`) | source-verified |
| Train to 0.5 is real | `trainWorker` +0.1 skill per paid session (`labour-management.ts:508-535`), `train_worker` tool at order 95 | source-verified |
| Certification path for health work | `CERT_EXAM_IDS` includes `livestock_safety`, `vet_assistant` (`workforce.ts:1180-1187`); `attemptCertification` charges 6,000c, seeded pass, retry cooldown, grants cert + skill (`:1032-1177`) | source-verified |
| Parlour specialization gate for a named hand | `SPECIALTY_REQUIRED` when `requestedWorkerId` lacks `specialty === 'milker'` or skill <0.5 (`registry-livestock.ts:1381-1396`); `operatorQualifiedForOperation` enforces the same mapped specialty/floor (`scheduler/index.ts:327-355`) | source-verified |
| Parlour prerequisites reachable | parlor `milking_parlor` delivered/serviced or a serviced robotic milker (`registry-livestock.ts:1282-1298`); bulk-tank serviceability (`:1484-1499`); capacity `parlorHoursForState` (`scheduler/capacity.ts:415-434`) | source-verified |
| Fatigue/capacity shared cap | `workerWithinDailyShiftCap` and `workerAvailable` applied to specialty hands (`registry-livestock.ts:1370-1378`); daily 1.5× shift cap (`labor.ts:556-568`) | source-verified |
| Fatigue accrues on the underlying worker | `updateWorkerDay(milker, {hoursWorked: milkingHours, paidHours: milkingWageHours, ...})` at `registry-livestock.ts:1818-1823` | source-verified |
| No-show risk | `noShowProbFor` live for standing duties and work orders (`workforce.ts:616,758`, `scheduler/index.ts:912`) but not consulted by `collect` — MILK-06 | source-verified |
| Silent owner fallback | with no explicit `workerId` and no ready specialist, `collect` chooses `'W-owner'` with no specialty/fatigue check — MILK-03 | source-verified |
| Seam specialty not invariant-backed | hidden state: assignment lives only on `workerSeams`, not `WorkerState` — MILK-01 | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce action=hire` (with `specialty: 'milker'`), `action=specialty` (post-hoc assignment), `action=status` (read), `action=certify`; `hire_worker` with `role: 'livestock'`, `skill >= 0.5`, `hourlyWageCents` inside the livestock band; `train_worker` to lift skill; `manage_livestock action=collect` with `herdId`, `product: 'milk'`, optional `workerId`, optional `timesPerDay` via `set_milking`.
- **Registration and availability:** `hire_worker` gated by `externalLaborAllowed`; `manage_livestock` hidden until `hasDomain(state, 'livestock')` (`registry.ts:1041-1078`); `manage_workforce` always exposed M/A/E. Dairy parlor requires a delivered machine or `assetForRule(state,'set_milking',herd.id)`; no hidden caller-forged prerequisite exists — cash/certification gates read state (`hire_worker` wage band, `attemptCertification` cooldown).
- **Handler:** `workforceToolEntries.invoke` → `setWorkerSpecialty`/`attemptCertification`; `hireEntry.tool.invoke` reused for `hire`; `manageLivestock` → `collectProduct` (`registry-livestock.ts#collect`).
- **Engine mutation:** worker seam specialty; worker `skill`/`certifications`/`training` on pass; milk parlor session stamps, worker `fatigue`/`payAccruedCents`, machine wear/breakdown, milk lot.
- **Scheduler/Night caller:** `operatorQualifiedForOperation` at dispatch (`scheduler/index.ts`) applies the same `SPECIALTY_FOR_OPERATION` gate for any `milking` order; in practice binding is synchronous in `collect`. Night passes settle accrued pay, injury, quit and missed milkings.
- **Persisted state and invariants:** `workerSeams[].specialty`, worker `skill`, `labour.wagesPayableCents`, herd `milkingsPerDay/missedMilkings/milkingsToday`, machine session stamps; invariants at `invariants-extra.ts:1792-1799` and `invariants-livestock.ts:93-131`.
- **Observation/alert:** `manage_workforce status` publishes `minSkill`/`skill`; readiness publishes `specialty`, `parlorQualified`, `noShowProb`, `injury/illness`; collect rejections name enabling tools (`manage_workforce action=specialty`, `hire_worker`, `rest_worker`, `buy_machine`, `lease_machine`, `repair_machine`).
- **Ledger/NAV settlement:** hire cost, training fee and cert exam post balanced entries; assignment free; wages accrue to `wagesPayableCents` (Stage 6).
- **Exact symbols:** `availableToolsForState`, `externalLaborAllowed`, `setWorkerSpecialty`, `trainWorker`, `attemptCertification`, `operatorQualifiedForOperation`, `collectProduct`, `workerWithinDailyShiftCap`, `parlorHoursForState`, `noShowProbFor`.
- **Evidence class:** source-verified; runtime reachability not re-probed.

## Section-3 stages covered

Stage 2 (best/worst assignment, skill floor, fatigue) — partial: named-hire floor is enforced, but the owner fallback bypasses it (MILK-03). Stage 3 (training/certs) — present. Stage 10 (no-show) — not on the collect path (MILK-06). Stage 11 (next enabling tool) — see Stage 5 doc.

## Assessment

**Partial.** A correct agent can arrive at the parlor with a skilled, rested, specially assigned hired milker using only public tools and state-derived gates. Three qualification gaps remain source-verified: seam-only hidden state (MILK-01), the silent owner fallback with no fatigue check (MILK-03), and no-show not being rolled on the actual collect path (MILK-06).
