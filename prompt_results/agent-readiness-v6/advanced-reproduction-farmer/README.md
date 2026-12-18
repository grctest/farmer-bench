# Audit: The advanced-reproduction farmer (agent-readiness-v6)

## Overall verdict

**Partially functional.**

- **Technical support:** Partial. The narrow assisted-reproduction chain is real and wired end-to-end: `schedule_sync_protocol` → paid veterinary/cash posting → `advanceReproductionNight` (live Night caller in `labor-system.ts#runNightDomainPasses`) → conception on the `breeding.conception` stream → `breeding.status:'bred'` → `advanceHerdGestation`/`recordHerdBirth` on Night; `transfer_embryo` posts a balanced fee and stamps a seeded recipient pregnancy; pending-AI alerts reach observation. Every gate (exposed, reachable, executed, effective, observable/recoverable, settled/durable, repeatable) has a live source path. It is not *fully* functional because of structural defects: the timed-AI conception path never receives a sire/semen/nitrogen selection, the 8-protocol cap is a lifetime cap because completed records are never pruned, embryo transfer skips breeding-readiness and has no record cap, and the recipient keeps a donor-genetics stamp that is never cleared.
- **Economic result:** Not verifiable. No fixed-seed dispatcher probe or live model was run (operator forbids tests and did not authorize a probe). Source-derived arithmetic confirms real costs (ovsynch 32,000 / presynch 26,000 / cosynch 38,000 cents; embryo transfer 250,000 cents at `EMBRYO_TRANSFER_SUCCESS = 0.5`) and balanced ledger postings, and confirms that assisted conceptions enter the same gestation/birth path as natural breeding. It also shows a structural gap: assisted births add head but no book value, and a purchased breedable herd (the opening scenario is layer-only) has no opening baseline, so its calf crop does not settle into NAV. That is a source-verified economic defect, not a profitability proof.

## Scope and evidence conventions

- **Persona:** an assisted-breeding technician running a full 365-day season through the public tool surface; the edge is conception — one paid protocol per breedable herd, timed-AI resolution on the Night conception stream, and donor-to-recipient embryo transfers. Parent selection, natural service, pregnancy-check scheduling, marketing and the farmer's home life are out of scope except where an assisted decision directly changes them.
- **Seed / ruleset / opening / horizon:** seed is operator-supplied and was **not** exercised (no probe). Static defaults: `rulesetId: 'realism_v1'` and `livestockDetail: 'individual'` from `src/farmbench/engine/run-config.ts#resolveRunConfig` / `#resolveLivestockDetail`; horizon 365 days (`DAYS_PER_CROP_YEAR`), four phases/day, 1,460 ticks. Reference opening `src/farmbench/engine/scenario.ts#LIVESTOCK` contains only `H-001` (`layer`, 60 head, no breeding seam), so a breedable cow/ewe herd must be acquired through `buy_livestock` before any protocol can be booked. For this audit **herd detail** (not cohort/individual) is the operative reproduction path; the finer-detail seam does not fork the reproduction settlement (`lat.md/livestock.md#Detail levels`).
- **Evidence labels:** **source-verified** (derived from current source; deterministic schema-export introspection included), **committed-artifact** (dated generated files, e.g. `docs/reference/tools/livestock-7.json`), **historical** (prior-remediation notes in the prompt and sibling audits), **runtime-probed** (none — no dispatcher probe, no live provider).
- No `bun test`, full check chain, live model provider, fixed-seed dispatcher probe, or source/test/catalog/config/`lat.md` modification was performed. Runtime behavior was **not re-probed**; dispatcher success is not claimed. All findings are **source-verified** unless noted.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | ARF-H1, ARF-H2 |
| Medium | 4 | ARF-M1, ARF-M2, ARF-M3, ARF-M4 |
| Low | 2 | ARF-L1, ARF-L2 |

See `findings-and-fixes.md` for exact file/symbol fixes, positive/negative regression scenarios and "Resolved since prior audit", and `verification.md` for the reality-vs-intent verification and evidence inventory.

## Documents

1. `stage-1-orientation.md` — `get_advanced_reproduction_status`, `get_herd_status`, `get_genetics`; breedable/open/pending visibility.
2. `stage-2-protocol-booking.md` — `schedule_sync_protocol` (`ovsynch`/`presynch`/`co_synch`), one unfinished protocol per herd, cost and cash posting.
3. `stage-3-timed-ai.md` — Night resolution on the 7/10/14-day AI date, conception probability, weather, efficacy, seeded outcome, breeding mutation.
4. `stage-4-embryo-transfer.md` — `transfer_embryo` aliases, compatible owned herds, open recipient, cost, seeded success, two-sided records.
5. `stage-5-alerts.md` — pending/overdue AI alerts, enabling follow-ups, failure recovery, status persistence.
6. `stage-6-calving.md` — assisted conception → gestation → Night birth, live births, colostrum reserves, herd value.
7. `stage-7-profit.md` — assisted/failed/repeated/omitted protocols, fees, cash, NAV and one-year economics.
8. `findings-and-fixes.md` — ranked findings, exact fixes, regression scenarios, resolved items.
9. `verification.md` — registry/dispatch chain verification, caller search, evidence inventory.
