# Findings and fixes — species-chore steward farmer

All findings below are **source-verified** against the current `src/farmbench` tree. No finding is asserted from a runtime probe. Severity follows prompt §6: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

Counts: **0 Critical, 1 High, 3 Medium, 2 Low.** No money-minting path was found (egg units are drawn from accrued `productUnits`, not fabricated), and no harness-crash path was identified in the chore loop.

---

## SC-01 — High — `mortality_pickup` is a paid no-op

**Claim (source-verified).** `SPECIES_CHORES.mortality_pickup` advertises cost 1,200¢ (`species-husbandry.ts:233-239`), but the `match` arm is `.with('mortality_pickup', () => undefined)` (`:531`) — no branch mutation. The handler still applies `healthDelta: 0` (`:551`) and posts a balanced labour-debit/cash-credit ledger entry for the full 1,200¢ (`:553-569`). No dead individual rows are retired, no disposal clock is cleared, and no care/disposal record is written. Searching every `mortality_pickup` reference in `src/` (10 hits) confirms no other consumer. The agent pays 1,200¢ for a state no-op, and dead-stock pressure/disposal remains unserviced by this advertised chore.

**Impact.** Advertised capability dead + materially misleading; paid no-op drains cash and leaves the disposal obligation it names unfulfilled.

**Exact fix.** In `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, replace the empty arm with a guarded action that (a) finds unsettled dead-stock on the herd (reuse `care.ts#recordDisposalCareTask`/`pairedDisposalClear` and the retirement step used by the paid disposal path), (b) returns `PRECONDITION_FAILED` with `reason: 'no dead stock to collect'` and no ledger posting when nothing is due, and (c) charges 1,200¢ only when a disposal is actually performed. Keep the once-per-day guard at `:305-311`. Add the effect to the `data` payload so `get_species_status`/`perform_species_chore` can disclose it. Do not change other chores' economics in this fix.

**Positive regression.** Seed a layer herd with a persisted dead individual / disposal clock due; call `perform_species_chore choreId=mortality_pickup` in M; assert exactly one 1,200¢ labour/cash posting, the dead row retired, the disposal clock cleared, and a disposal care record appended.

**Negative regression.** On a herd with no dead stock, the same call returns `PRECONDITION_FAILED`, leaves cash/ledger/care/inventory byte-identical, and a repeat same-day call returns `PRECONDITION_FAILED` without a second posting.

---

## SC-02 — Medium — Chore intervals advisory at execution; single `lastChoreId` allows same-phase repeats by alternation

**Claim (source-verified).** `lastChoreOrdinal` (`species-husbandry.ts:121-172`) and `intervalDays` are consumed only by `speciesChoreAlerts` (`:745-748`) and the Night missed-chore loop (`:992-999`). Execution deduplication (`:296-303`) checks only `detail.lastChoreId === choreId && lastChoreYearIndex/Day/Phase === clock`; the success patch overwrites the single `lastChoreId` (`:542`). Therefore:
1. A chore can be re-claimed in a different phase on the same day and on consecutive days regardless of `intervalDays` (e.g., `hoof_check` every day despite 60d).
2. Within one phase, doing chore A, then B, then A again passes the guard because `lastChoreId` is now B — so A is charged repeatedly in the same tick. `collect_eggs` (`:352-357`) and `mortality_pickup` (`:305-311`) have extra same-day guards; other chores do not.
Health/litter values are capped, so repeats mainly drain cash and bypass advertised cadence rather than minting value.

**Impact.** Partial mechanic + material agent friction: the published intervals/costs are not enforced where money moves, and the dedup invariant is weaker than advertised ("one claim per chore per phase tick").

**Exact fix.** In `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, add an execution-time due check using `lastChoreOrdinal(detail, choreId)` + `SPECIES_CHORES[choreId].intervalDays` and refuse with `CHORE_NOT_DUE` (or `PRECONDITION_FAILED` + `reason`/`dueDay`) when `clockOrdinal(...) - last < intervalDays`; keep the same-day `collect_eggs`/`mortality_pickup` guards. Replace the single `lastChoreId` dedup with per-chore phase stamps (or a bounded set of `choreId@year-day-phase` keys on `SpeciesDetailState`) so alternating chores cannot re-claim the same chore in one phase. Extend `lastChoreOrdinal` to read the new stamps; keep `speciesChoreAlerts` and `advanceSpeciesChoresNight` on the same accessor so alerts and execution agree.

**Positive regression.** Run `hoof_check` on day 1, then day 2: day 2 returns `CHORE_NOT_DUE` with a `dueDay`; cash and state unchanged. After the 60-day interval, the same call succeeds and charges once.

**Negative regression.** In one phase, call `check_brooder`, then `manage_litter`, then `check_brooder`: the third call returns `PRECONDITION_FAILED`/`CHORE_NOT_DUE` (not a second 900¢ charge). `collect_eggs` twice on the same day still returns `PRECONDITION_FAILED`.

---

## SC-03 — Medium — Species chores bypass the per-herd phase chore cap and overtime pricing

**Claim (source-verified).** `lat.md/scheduler.md#Work orders` states routine care actions increment a per-herd phase chore counter up to `HERD_CHORE_PHASE_CAP = 8` and price extras through `herdChoreOvertimeCostCents()` (`engine/herd-work.ts:52,128-199`). `recordDirectHerdChore` is called by `tools/livestock/registry-livestock.ts:355` and the herd-work helpers (`herd-work.ts:404,458,548`), but **not** by `performSpeciesChore` (`species-husbandry.ts:275-595`). Thus a chore-steward herd can exceed eight direct chores in a phase with no overtime charge and no `CHORE_CAP_EXCEEDED` notice — a real capacity/accounting bypass distinct from the scheduler's work-orders path.

**Impact.** Partial mechanic / hidden state: one class of routine care is exempt from a published capacity-and-cost rule.

**Exact fix.** In `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, call `recordDirectHerdChore(state, herdId, clock)` after the chore-specific state is built and before returning; thread its `state` (including any once-keyed overtime ledger posting, cash recomputation, and `CHORE_CAP_EXCEEDED` notice) into the returned `state`. Import `recordDirectHerdChore` from `engine/herd-work.ts`. Ensure the `ignoredArgs`/result data exposes the overtime cents for the agent.

**Positive regression.** Nine distinct chores on one herd in a single phase produce exactly one `CHORE_CAP_EXCEEDED` notice and one `herdChoreOvertimeCostCents()` labour/cash posting for the ninth, with cash recomputed from the ledger.

**Negative regression.** Eight or fewer chores in a phase produce no overtime posting/notice; a rejected chore (e.g., insufficient funds) does not increment the counter or charge overtime.

---

## SC-04 — Medium — `collect_eggs` mints a valued egg lot without the inventory/livestock_sales posting used by the parallel collect paths

**Claim (source-verified).** `performSpeciesChore`'s `collect_eggs` arm appends a lot with `quantity = dozens*12`, `valueCents = dozens*EGG_CENTS_PER_DOZEN`, and a state-derived grade to `state.inventory` (`species-husbandry.ts:420-449`), but the only ledger entry the handler posts is the chore labour/cash charge (`:553-569`). The equivalent `collect` seam posts `inventory` debit + `livestock_sales` credit at lot creation (`tools/livestock/registry-livestock.ts:1792-1804`), and the nightly automation collector does the same (`engine/automation-effects.ts:281-293`). At sale, `livestockSaleBookValueEntries` credits `inventory` for the lot's book value (`livestock-value.ts:403-408`, `registry-livestock-sales.ts:1487-1497`) that was never debited. Scored NAV sums `state.inventory` lot values (`scoring.ts:771-775`) while balance-sheet statements read ledger accounts (`lat.md/finance.md#Lifecycles and reports`), so the two views diverge for chore-minted egg lots.

**Impact.** Partial mechanic / book-and-report divergence in the double-entry invariant the benchmark advertises ("every balance scoring reads is a projection of posted ledger entries", `lat.md/finance.md:Ledger`). Not a NAV money mint, but a real accounting defect on this persona's primary revenue seam.

**Exact fix.** In `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, post a balanced `inventory` debit / `livestock_sales` credit for `valueCents` at the moment the egg lot is minted (mirror `registry-livestock.ts:1792-1804`), keyed once by `eggLotId` via `postOnceKeyedLedgerEntry`, and recompute `finance.cashCents` from the resulting ledger. Fold that ledger into the final returned state (do not double-post the labour/cash entry). Alternatively, route `collect_eggs` through the same `collectLivestockProduct` helper used by `manage_livestock action=collect` so one authority owns lot creation and posting.

**Positive regression.** A single `collect_eggs` call produces one 700¢ labour/cash entry **and** one `valueCents` inventory debit / livestock_sales credit; the ledger inventory account equals the sum of `state.inventory` lot values; `get_balance_sheet` inventory matches scored inventory NAV.

**Negative regression.** A refused collection (no production, withdrawal-blocked, duplicate same day) posts nothing and leaves the ledger and inventory byte-identical; a retry after a successful collection cannot double-post the inventory debit (once-keyed).

---

## SC-05 — Low — Egg warm-storage haircut unreachable for persona-minted lots

**Claim (source-verified).** `advanceSpeciesChoresNight` computes `warm = (stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C) > EGG_SAFE_STORAGE_TEMP_C` (`species-husbandry.ts:1040`). Both egg-lot writers used by this persona — `collect_eggs` (`species-husbandry.ts:443-446`) and the automation collector (`automation-effects.ts:294-312`) — set `storageQuality = { storedYearIndex, storedDay }` with **no `holdingTempC`**. The fallback is 7 °C (not warm), so the 7-day→B and 14-day→C warm haircuts (`EGG_WARM_HAIRCUT_DAYS`, `EGG_WARM_SPOIL_DAYS`) are dead for persona lots; only the 21-day `EGG_STALE_DAYS`→B step fires. The `EGG_CENTS_PER_DOZEN` constant added in remediation sets lot *value*, not storage temperature, so it does not close this item.

**Impact.** Localized dead mechanic / misleading published cold-chain constants.

**Exact fix.** Either (a) stamp `holdingTempC` on minted egg lots from a persisted, state-owned coop/storage temperature (do not accept it from tool args), or (b) derive the warm branch from already-persisted floor-egg/litter/coop state in `advanceSpeciesChoresNight` instead of `holdingTempC`. Keep grade steps monotonic (`eggStoredGradeRank`, `:1052-1054`) and the notice once-per-day. Update `lat.md/livestock-systems.md#Egg grading, cold chain and guardian-dog readiness` to match whichever authority is chosen.

**Positive regression.** An egg lot minted on a warm-coop herd and aged 7/14 nights steps B then C with `EGG_COLD_CHAIN` notices naming `sell_product product=eggs`.

**Negative regression.** A cold-stored lot (≤7 °C) ages 21 nights and steps only once to B (`EGG_STALE`), and an already-C lot never upgrades or re-fires for the same age.

---

## SC-06 — Low — `perform_species_chore` description mislabels `collect_eggs`

**Claim (source-verified).** The tool description says `collect_eggs (counting only, no saleable lot)` (`tools/registry/species-husbandry.ts:48`), while the handler mints a graded, origin-stamped, value-bearing inventory lot (`species-husbandry.ts:405-449`, `label` at `:192` already says "book a graded, origin-stamped egg lot"). A text-only agent following the tool description will not expect a saleable lot or the `eggLotId` in the result.

**Impact.** Localized document/schema drift; materially misleading on the persona's main revenue chore.

**Exact fix.** Update the description in `src/farmbench/tools/registry/species-husbandry.ts:48` to say `collect_eggs (books a graded, origin-stamped saleable egg lot; one per day)` and mention the `eggLotId` result key. Because the registry caches schemas with `TOOL_SCHEMA_VERSION` (`tools/registry.ts`), bump that version if the description is part of the cached descriptor.

**Positive regression.** Exporting provider schemas shows the corrected `perform_species_chore` description and the `eggLotId` result disclosure; a schema/doc parity check passes.

**Negative regression.** No other tool description is altered; a stub that still says "counting only" fails the parity check.

---

## Resolved since prior audit (do not re-report as open)

Both items below were checked against **current** source; they are **source-verified resolved**, not open findings.

1. **Prior guardian-dog walk finding (not reproducible).** `performSpeciesChore`'s `walk_guardian_dogs` arm writes only `guardianWalkYearIndex/Day` on `herd.predation` and `speciesDetail` (`species-husbandry.ts:472-490`); it writes no `guardian_dog` control (confirmed by source search). `guardianWalkReduction` (`:602-643`) consumes the persisted stamp, and `assignedGuardianReduction` (`predation.ts:272-294`) feeds `predationRisk` (`predation.ts:415-422`). No chore installs or auto-services a predation control. **Resolved.**
2. **Dead `advanceSpeciesChoresNight` caller.** The helper now has a live, unconditional Night caller: `labor-system.ts#runNightDomainPasses:548`, invoked by `createLaborSystem:1173-1175` on every night for owner-only and hired-crew farms, and registered in `engine/systems.ts:193`. **Resolved.**

Note on the "egg-haircut item": the remediation-added `EGG_CENTS_PER_DOZEN` (`automation-effects.ts:78-81`, consumed at `species-husbandry.ts:429`) fixes lot *value*, but does **not** close the warm-storage haircut — that item is re-reported at its current owner as SC-05, as the prompt's re-audit guard requires.

## Severity ranking rationale

- **High (SC-01):** an advertised, paid capability is dead — prompt High class "advertised capability dead / materially misleading". No state corruption or money mint, so not Critical.
- **Medium (SC-02/03/04):** partial mechanics / hidden capacity / book divergence with real agent friction but no crash or mint.
- **Low (SC-05/06):** dead helper branch and description drift localized to one tool/helper.

No Critical finding: egg units are always drawn from accrued `productUnits` with floor-adjusted draw and a same-day lot-id guard, so the persona cannot mint eggs or cash through the chore path (source-verified, stages 3–4).
