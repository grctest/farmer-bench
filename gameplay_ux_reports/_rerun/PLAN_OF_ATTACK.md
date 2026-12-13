# Plan of attack - gameplay UX gaps

> Scope: the 43 **Not supported** and 21 **Needs core work** reports from the 738-prompt gameplay UX re-run (see `gameplay_ux_reports/LEDGER.md`). Each item is a report; the report is the spec.
> Location note: kept with the re-run tooling because `latest_plans/` no longer exists in this workspace.

## How to read this plan

- **Type:** `F` = frontend-fixable; `C` = needs core work (engine/catalog/scoring/projection) before an honest UI exists; `F+C` = UI shell can land now but stays in an honest unavailable state until the core piece lands.
- **Size:** `S` = one focused change; `M` = a screen, card or projection; `L` = a new desk or cross-cutting surface; `XL` = a desk plus core plumbing.
- **Priority:** `P0` = unblocks several reports or blocks honest UI; `P1` = core player-facing loop; `P2` = evidence surface or long tail.
- **Exit criterion for every item:** re-run its prompt, the verdict improves (or the core dependency is recorded and the UI states the unavailable value honestly), and `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py` regenerates `LEDGER.json`/`LEDGER.md`.
- **Guardrails:** no app runs, no full test suite and no full check chain; per change run only targeted checks (`biome` on touched files, `tsc` if the project already does, the specific `bun test` file). Never edit `gameplay_ux_prompts/`, catalogs or `lat.md/` to make a report pass.

## Inventory

| Workstream | Reports | Frontend-only | Core-blocked | Mixed |
|---|---|---|---|---|
| WS1 Apiary & pollination | 4 | 3 | 1 | 0 |
| WS2 Field intelligence & spatial evidence | 6 | 6 | 0 | 0 |
| WS3 Validity & release evidence | 14 | 13 | 1 | 0 |
| WS4 Yard, equipment & infrastructure | 8 | 4 | 4 | 0 |
| WS5 Livestock, pasture & people | 8 | 3 | 5 | 0 |
| WS6 Security, incidents & recovery | 5 | 3 | 1 | 1 |
| WS7 Information, advisors & AI cockpit | 7 | 4 | 3 | 0 |
| WS8 Greenhouse, nursery & specialty | 5 | 2 | 3 | 0 |
| WS9 Records, sessions & seed | 3 | 3 | 0 | 0 |
| WS10 Finance, marketing & negotiation | 4 | 1 | 3 | 0 |
| **Total** | **64** | **42** | **23** | **1** |

## Sequencing

- **Phase 0 - shared shells (P0, do first).** Build the four desks that many reports live in, each read-only over existing observations: Validity desk (WS3 shell), Field layers inspector (WS2), Apiary desk (WS1), Security desk (WS6). One shell, many reports.
- **Phase 1 - core unblocks (P0).** The engine/catalog fixes that otherwise force fake UI: certification premiums for livestock products, flower lot sale without cooler, zone lot provenance, ration/mineral projections, soil pH, gate access state, emergency-loan state and repayment, negotiation band, pumpkin produce lot class, predatory-mite target, competitor market design, yard containment wiring, calibration waiver scope, p95 gate exit code, ruleset parity check, prompt-budget disclosure fields, domain capability report, owner-hours catalog entry.
- **Phase 2 - player surfaces (P1).** Yard/equipment workflows, livestock and pasture boards, greenhouse and nursery, records/sessions.
- **Phase 3 - evidence and long tail (P2).** Remaining validity sections, lens library, information/advisor/memory surfaces, seed production, chain map.

---

## WS1 - Apiary & pollination (4 reports, 1 desk)

The engine already computes forage index, bloom windows, siting hazards and pollination overlap; the dashboard has no apiary surface. Build one **Apiary desk** (tabbed: Hives, Bloom, Forage, Pollination, Siting) and let three reports ride it.

- `[F·L·P0] environmental-prompts/32-bee-foraging-weather-farmer.md` - hive cards (colony, queen, stores, health), forage window strip from `forageIndex`/`inBloom`, harvest dialog with grade and moisture, pollination overlap card.
- `[F·M·P0] environmental-prompts/33-bloom-calendar-farmer.md` - bloom calendar, bloom stage on the field card, mowing warning for the 45-day nectar blackout.
- `[F·M·P0] environmental-prompts/41-hive-siting-environmental-hazards-farmer.md` - site scout with score, drift exposure and neighbour proximity, relocation dialog, hive detail.
- `[F+C·M·P1] plan-prompt/competitor-04-npc-willow.md` - apiary channel panel reads published data; NPC supply pressure on honey prices/contracts is a core market-design question, parked as core-deferred with an honest "no modelled pressure" label.

**First step:** Apiary desk shell + hive cards over the existing apiary observation. **Done when:** 32/33/41 verdicts improve and the desk is reachable from the farmstead map.

## WS2 - Field intelligence & spatial evidence (6 reports, 1 map layer control)

The grid layers already exist; the player sees raw numbers. Build a **Layers inspector** on the Field desk plus a map layer control (one control, not one panel per layer).

- `[F·L·P0] extra-prompts/spatial/14-layer-inventory-farmer.md` - layer registry: name, value, unit, checksum coverage for the 18 rasters + 6 quality channels; map layer toggle.
- `[F·M·P0] extra-prompts/spatial/12-zone-strip-geometry-farmer.md` - strip overlay, zone table with rows/cells, zero-row notice, layout preview.
- `[F·M·P0] extra-prompts/spatial/11-cell-kernel-close-farmer.md` - day-close receipt with the six channels, thermal fallback, zero-GDD explanation, cell inspector.
- `[F·M·P1] extra-prompts/spatial/01-burn-threshold-farmer.md` - burn threshold and burn layer, half-versus-whole comparison, burn receipt.
- `[F·M·P1] extra-prompts/spatial/07-standard-flag-neutrality-farmer.md` - HUD stops badging a forced `realismv1` run "Standard · scored"; show resolved ruleset, explicit flags, season fingerprint beside NAV.
- `[F·S·P1] extra-prompts/operations/12-coverage-run-cap-fallback-farmer.md` - coverage view with acres-exact progress, percentage band, reason chip, unavailable placeholder.

**First step:** layer registry projection → map layer control → cell inspector. **Done when:** no player-facing grid number is unlabeled raw detail.

## WS3 - Validity & release evidence (14 reports, 1 desk)

The V1-V9 validity reports, publication gate and provenance registers exist in `src/farmbench/validity/` and `scripts/`; the dashboard exposes only a five-row summary. Build one **Validity desk** in the AI cockpit/evidence area with a section per gate (low juice, high precision, everything inspectable).

- `[F·L·P0] extra-prompts/validity/10-release-publication-seam-farmer.md` - release report → publication gate, with the misleading "release-ready" badge removed.
- `[F·M·P0] extra-prompts/validity/15-evidence-assembly-completeness-farmer.md` - section checklist, source labels, missing-id report, release wiring.
- `[F·M·P0] extra-prompts/validity/09-catalog-provenance-register-farmer.md` - tag split, constant table, coverage, gap report, provenance hash.
- `[F·M·P0] extra-prompts/validity/13-v9-tool-boundary-security-farmer.md` - declared vs exposed tools, secret scan, record provenance, gate verdict.
- `[F·M·P0] extra-prompts/validity/05-calibration-registry-gate-farmer.md` - the two calibration paths made visible; they cannot disagree until the engine consults the registry.
- `[F+C·M·P0] extra-prompts/validity/04-calibration-waiver-scope-farmer.md` - fix the fail-open scope check (range, `sourceVersion`, expiry, missing metadata) before the waiver drawer ships.
- `[F·M·P1] extra-prompts/validity/14-performance-budget-gate-farmer.md` - p95 vs committed baseline; make the profile command exit non-zero on breach.
- `[F·M·P1] extra-prompts/validity/17-realism-performance-parity-gate-farmer.md` - parity card and case table; add the missing committed ruleset-parity check.
- `[F·M·P1] extra-prompts/validity/03-reference-year-honesty-farmer.md` - reference year, artifact fields, drift verdict; close `gate: null` in the attestation.
- `[F·M·P1] extra-prompts/validity/06-baseline-recompute-farmer.md` - seed, claim, recomputed NAV and finalHash side by side.
- `[F·M·P1] extra-prompts/validity/11-nightly-harness-gate-farmer.md` - samples, failure groups, hashed artifact, whether release consumed it.
- `[F·M·P2] extra-prompts/validity/12-exploit-metamorphic-coverage-farmer.md` - contract table, margins, wiring matrix, release entry.
- `[F·M·P2] extra-prompts/validity/16-errata-rerun-and-retention-farmer.md` - freshness card, retention list, errata probe, `failureClass` in the runs table.
- `[F·M·P2] testing_prompts/51-lens-seed-reconciler.md` - lens library, claim ledger, seed selector, four-verdict replay diff.

**First step:** desk shell + release seam + evidence checklist. **Done when:** a student can answer "is this run publishable, and why" without reading JSON.

## WS4 - Yard, equipment & infrastructure (8 reports)

- `[F·M·P0] environmental-prompts/46-equipment-winter-lay-up-farmer.md` - yard board, freeze countdown, lay-up dialog, winter log, spring card; add `lay-up machine` to the guided catalog.
- `[F·M·P0] environmental-prompts/48-flood-machinery-emergency-farmer.md` - Yard desk Emergency tab, flood watch, incident board over the existing incidents.
- `[F·M·P1] plan-prompt/equipment-21-roller.md` - roller window indicator, rolling log; expose the engine `roll` operation as a guided action with its five-day window.
- `[F+C·M·P1] plan-prompt/equipment-24-lime-capable-spreader.md` - lime kit state, recommendation, expected pH delta; needs soil pH in the observation.
- `[F+C·M·P1] plan-prompt/equipment-27-forage-cutter.md` - forage planner, mow/rake actions, windrow projection, quality gauge.
- `[F+C·S·P1] plan-prompt/infra-06-gate.md` - gate card with lock state and access list; needs access-gating state and the asset list in the projection.
- `[F·M·P1] plan-prompt/manure-04-compost-windrow.md` - windrow card matching real records: yard slot, stage, clock, turn prompt.
- `[F·M·P1] scenario-prompts/36-sprayer-hygiene-farmer.md` - sprayer card, changeover wizard, rinsate drawer, pollinator notice, label-check sheet, application ticket.

## WS5 - Livestock, pasture & people (8 reports)

- `[F+C·M·P0] plan-prompt/input-10-tmr-ration.md` - ration builder, completeness meter, response card, switch penalty; needs the ration projection.
- `[F+C·M·P0] plan-prompt/input-11-mineral-mix-species-safety.md` - mineral card with species badge, copper band, withdrawal and sale gate; needs the copper projection.
- `[C·M·P0] plan-prompt/certification-03-welfare-certified.md` - map welfare certification `crop_ids` to livestock products and processor outlets, then a welfare card and herd panel.
- `[C·M·P0] plan-prompt/certification-04-grass-fed.md` - same mapping for grass-fed; then pasture board, grazing log, paddock map layer, grass-fed card.
- `[C·S·P1] plan-prompt/beneficial-04-predatory-mite.md` - retarget the mite profile to gray leaf spot before any release card promises it.
- `[F·L·P1] scenario-prompts/81-pasture-grazing-lease-farmer.md` - pasture map, rotation board, stocking card, reserves card, lease sheet.
- `[F·M·P1] scenario-prompts/60-intercrop-grazing-farmer.md` - field companion ribbon, grazing dialog, herd reserve link, N-credit readout.
- `[F+C·L·P1] scenario-prompts/88-hands-off-delegator-farmer.md` - calibration loop UI (autonomy policy, review outcomes, spend limits, auto-verify labels); needs per-night auto-verify projection.

## WS6 - Security, incidents & recovery (5 reports)

- `[F·L·P0] plan-prompt/infra-10-farm-security-controls.md` + `[F·L·P0] scenario-prompts/79-farm-security-farmer.md` - one Security desk: control catalogue, deterrence meter, patrol clock, alarm inbox, theft log attributing each control.
- `[F·M·P1] scenario-prompts/113-incident-command-responder-farmer.md` - incident surface with kinds, playbook steps, deadlines, per-day loss.
- `[F·M·P1] testing_prompts/38-disaster-double-recovery-farmer.md` - Disaster desk: damage receipt, recovery ledger, aid ceiling, shared-loss recap.
- `[F+C·M·P1] environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md` - yard entity, Yard card, containment action wired into the Night caller's containment argument.

## WS7 - Information, advisors & AI cockpit (7 reports)

- `[F·M·P1] extra-prompts/information/02-rumour-reliability-farmer.md` - town board, event calendar, flag shelf, field-risk link.
- `[F·S·P1] extra-prompts/information/14-advisor-standing-farmer.md` - standing band chip, weighting chip, standing detail card, decision trail; add standing to the wire advice view.
- `[F·M·P1] extra-prompts/information/17-agent-memory-archival-recall-farmer.md` - notebook card, archive browser, overflow banner, scratchpad card, restore flow.
- `[F·M·P1] extra-prompts/observability/04-opportunity-rotation-farmer.md` - Opportunity board grouped by domain, count reconciliation, card actions.
- `[F+C·M·P1] extra-prompts/interaction/04-owner-hours-income-farmer.md` - Owner's day card, side income panel, custom-job board; needs the tool in the guided catalog.
- `[F+C·M·P2] extra-prompts/interaction/10-activated-domain-invariants-farmer.md` - coverage matrix and opportunity list; needs a per-domain capability report.
- `[F+C·M·P2] extra-prompts/observability/12-prompt-budget-truncation-farmer.md` - Delegate-the-Day review showing discovered budget, trim steps, dropped alerts/tools; needs routes and protocol fields.

## WS8 - Greenhouse, nursery & specialty (5 reports)

- `[F·L·P1] environmental-prompts/57-greenhouse-climate-ipm-farmer.md` - greenhouse house card: climate dial, humidity blend, mould hours, degree-hours, beneficial releases, energy receipt.
- `[F·M·P1] environmental-prompts/71-transplant-chill-establishment-farmer.md` - nursery desk: batch card, night forecast, hand-off dialog, stand reconciliation.
- `[F+C·M·P1] plan-prompt/crops-09-pumpkin.md` - contract gate, hand-harvest crew cost, pollination card, cool-holding clock; needs a produce lot class.
- `[F+C·M·P2] scenario-prompts/93-minimum-input-flower-farmer.md` - Frugal plan card, compare baseline, saved-versus-lost ledger; unblock a no-cooler holding/sale path.
- `[F+C·L·P2] scenario-prompts/96-flower-zone-specialist-farmer.md` - Zones desk, zone map/table, cut board, rollup strip; fix zone provenance in the lot passport first.

## WS9 - Records, sessions & seed (3 reports)

- `[F·M·P1] extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md` - batch snapshot/rollback surface, seam checklist, strike/lock counters, transcript diff.
- `[F·M·P2] scenario-prompts/99-seed-production-farmer.md` - seed surface: SKU approval, purity, isolation, refuge, saved-seed licence, seed ticket.
- `[F·M·P2] consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md` - chain map with hop inspector, break card, persisted carrier id.

## WS10 - Finance, marketing & negotiation (4 reports)

- `[F+C·M·P1] plan-prompt/finance-10-emergency-microloan.md` - emergency card, annual equivalent, reminder, default receipt, second-draw guard, repay action; needs structured loan state.
- `[C·M·P1] sales-prompts/66-agritourism-season-revenue-farmer.md` - offerings view, calendar, host dialog, policy banner, day-of checklist once owner-hour conflicts are resolved.
- `[C·M·P2] plan-prompt/competitor-02-npc-orchard.md` - attribute basis to the neighbour; broker capacity is a core market-design change.
- `[C·M·P2] testing_prompts/34-reservation-probe-farmer.md` - negotiation desk, session card, transcript, offer composer with the accepted band, conflict badge, redaction legend; needs the band published.

## Quick wins first (S/M, high payoff)

1. WS2 ruleset HUD (`spatial/07`) and coverage band (`operations/12`).
2. WS7 advisor standing chip (`information/14`).
3. WS4 roller window (`equipment-21`).
4. WS3 desk shell with release seam + evidence checklist (`validity/10`, `validity/15`).
5. WS1 Apiary hive cards (`environmental-prompts/32`).

## Risks

- Desk sprawl: each workstream adds one desk with tabs; never one panel per report. If a proposal needs a new top-level surface, it must reuse an existing desk first.
- Core scope creep: WS3/WS5/WS10 contain engine changes that are not UX. Keep them in a separate core backlog (`gameplay_ux_reports/CORE_BACKLOG.json` already exists) and never let the UI pretend they are done.
- Honest unavailable states: when a number is not published, the UI says so with a reason; it never reconstructs the value client-side.
