# Flower cutting crew — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Critical — Critical — Critical — a flower cut books no per-cut hours and has no cut-rate derivation (STILL OPEN).

This re-run re-derived the whole loop from current `src/` and current `lat.md/` (direct reads). Persona/evidence parameters recorded: **seed 1–3 (reference baseline only), ruleset `standard`, opening scenario scripted crop-and-layer (`scripted_farm_year`), horizon 365 days**; no persona-specific flower-cut driver exists, so no crew profitability is claimed. Workers are treated strictly as working capacity; home life is out of scope.

## Stage index (section 3 of the prompt)

| Stage | File | Verdict | Top finding |
|---|---|---|---|
| 1. Identity, hiring and discovery | `stage-01-identity-hiring-and-discovery.md` | Partially functional | F-02 |
| 2. Qualification for a flower cut | `stage-02-qualification-for-a-flower-cut.md` | Not functional | F-02 |
| 3. Availability, no-shows and reliability | `stage-03-availability-no-shows-and-reliability.md` | Partially functional | F-01 |
| 4. Per-cut hours and work-order binding | `stage-04-per-cut-hours-and-the-work-order-binding.md` | Not functional | F-01 |
| 5. Fatigue, recovery and overtime | `stage-05-fatigue-recovery-and-overtime.md` | Partially functional | F-01 |
| 6. PPE, heat and safety | `stage-06-ppe-heat-and-safety.md` | Partially functional | F-05 |
| 7. Cost posting: wages and owner labour | `stage-07-cost-posting-wages-and-owner-labour.md` | Partially functional | F-03 |
| 8. Task assignment, delegation and observation | `stage-08-task-assignment-delegation-and-observation.md` | Partially functional | F-04 |
| 9. Interaction with crop and implement | `stage-09-interaction-with-the-crop-and-implement.md` | Partially functional | F-01 |
| 10. Failure modes and recovery | `stage-10-failure-modes-and-recovery.md` | Not functional | F-01/F-02 |
| 11. Profit, invariants and repeatability | `stage-11-profit-invariants-and-repeatability.md` | Not verifiable | F-01/F-03 |

## Finding summary

**6 open findings** — F-01 Critical, F-02/F-03/F-04 High, F-05 Medium, F-06 Low. All six were re-verified against current source and still reproduce; none was resolved by the recent source changes. Full detail, fixes and regression scenarios are in `findings-and-fixes.md`.

## Now-fixed / no-longer-reproducing items

None of the six open flower-cut findings was fixed since the prior audit. Re-confirmed working (source-verified, not findings): generic hire/availability/fatigue/PPE/filing/no-show/reliability/delegation systems have live callers; `applyFlowerHarvestCompletion` (`crop-completion.ts:1190`) persists grade/bunches/cut counters; hiring authority is `engine/labour-management.ts` (British spelling). The misspelled `labor-management.ts` citation remains a documentation-drift note only, not a finding.

## Evidence limits

No `bun test`, no full check chain, no live model provider, no fixed-seed public-dispatcher probe. Source-derived arithmetic establishes the impossibility of a skilled, per-cut, fatigue/PPE-governed flower cut; it does not prove any dispatcher path succeeds. The shipped scripted-year baseline is a dated committed artifact, not proof that today's source behaves identically or that the crew is profitable.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Critical — Critical — Critical — a flower cut books no per-cut hours and has no cut-rate derivation (STILL OPEN).

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-01` — Critical — Critical — Critical — a flower cut books no per-cut hours and has no cut-rate derivation (STILL OPEN)
- `F-02` — High — High — High — no flower-cutting specialty or operation mapping (STILL OPEN)
- `F-03` — High — High — High — owner labour settles at zero hours at Night (STILL OPEN)
- `F-04` — High — High — High — no standing-duty or task kind for a flower cut (STILL OPEN)
- `F-05` — Medium — Medium — Medium — PPE and heat safety live but not flower-cut specific (STILL OPEN)
- `F-06` — Low — Low — Low — skill is a value multiplier, not a shared hours source (STILL OPEN)

Resolved since the prior audit:

- Work-window / cooler-capital exports — **Re-verified fixed:** `workWindowGateForOrder`/`workWindowOperationForOrder` (`work-windows.ts`), `FLOWER_COOLER_CAPITAL_CENTS` (`infrastructure-assets.ts`); these do not close the per-cut hours, specialty, owner-labour or standing-duty gaps

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
