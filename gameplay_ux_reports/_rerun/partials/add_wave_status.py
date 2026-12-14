import os

root = "/workspace/farmer-bench/gameplay_ux_reports/_rerun/partials"

status = {
"01-consequence-chains": (
 "work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.",
 "`consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md` (Not supported) - chain map, hop inspector, break card and a persisted carrier id; the full consequence contract / entity-page shell also remains."),
"02-weather-water-environment": (
 "regime-aware 7-day weather strip, band gauge, field environment board, storage threshold honesty, weather recap.",
 "`environmental-prompts/48-flood-machinery-emergency-farmer.md` and `71-transplant-chill-establishment-farmer.md` (Not supported); `78-yard-runoff-ditch-contamination-farmer.md` (Needs core work - yard containment is not wired into the Night caller)."),
"03-observability-operations-spatial": (
 "notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.",
 "`observability/04-opportunity-rotation-farmer.md`, `operations/12-coverage-run-cap-fallback-farmer.md`, `spatial/01-burn-threshold-farmer.md`, `spatial/11-cell-kernel-close-farmer.md`, `spatial/12-zone-strip-geometry-farmer.md`, `spatial/14-layer-inventory-farmer.md` (Not supported); `observability/12-prompt-budget-truncation-farmer.md` (Needs core work). Grid checkpoint/codec evidence and a true world id are still missing."),
"04-information-integrity-interaction-validity": (
 "evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.",
 "15 area reports remain: `information/02`, `information/17`, `integrity/15`, `interaction/04`, `interaction/10` (Needs core work), and `validity/03`, `05`, `06`, `09`, `11`, `12`, `13`, `15`, `16`, `17` (Not supported). Persisted release evidence beyond the new route, memory archival, owner-hours income and the domain capability report are the recurring blockers."),
"05-livestock-and-wildlife": (
 "complete herd projection, species module registry, pond/wildlife/beneficial cards, species verbs, shop species cards, herd standstill/withdrawal.",
 "No area report is below Partially supported. Milk hold/fat/protein projection and the remaining Phase 2/3 herd, wildlife and beneficial `[L]` items are still open."),
"06-crops-pests-and-perennials": (
 "field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.",
 "No area report is below Partially supported. The crop-protection label catalog and the remaining Phase 2/3 `[L]` items (resistance program view, perennial block workspace) are still open."),
"07-inputs-water-and-sensors": (
 "amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.",
 "No area report is below Partially supported. Sensor sparkline history, water-right acquisition detail and the remaining input-market `[L]` items are still open."),
"08-equipment-fleet": (
 "dealer browser/compare, machine identity page, calibration state, structure detail, loader bay, work-order receipt.",
 "`plan-prompt/equipment-24-lime-capable-spreader.md` and `equipment-27-forage-cutter.md` (Needs core work - soil pH projection, forage actions and quality projection)."),
"09-automation-infrastructure-energy": (
 "power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.",
 "No area report is below Partially supported. The remaining Phase 2/3 `[L]` items in this doc (automation rule editor, outage history) are still open."),
"10-people-and-contractors": (
 "crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.",
 "No area report is below Partially supported. Payroll detail, contractor capacity by pool and the remaining delegation `[L]` items are still open."),
"11-finance-programs-land-and-competitors": (
 "certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.",
 "`plan-prompt/certification-04-grass-fed.md`, `competitor-02-npc-orchard.md` and `competitor-04-npc-willow.md` (Needs core work - livestock certification mapping and NPC market design)."),
"12-processing-manure-and-logistics": (
 "stable record kinds, typed manure/value-added/postharvest slices, Manure hub, line cards + aging ladder, batch wizard, destination board, florist bench.",
 "No area report is below Partially supported. The remaining Phase 2/3 `[L]` items in this doc (processing line capacity planner, destination ranking) are still open."),
"13-sales-and-markets": (
 "market board v2, typed engine-slice cards, contract book (contracts/receivables/negotiation), settlement receipts, buyer cards, sale-flow shell.",
 "`sales-prompts/66-agritourism-season-revenue-farmer.md` (Needs core work - owner-hour conflict). `get_elevator_matrix` destination ranking, flower cooler/decay and the per-grade price ladder, and the negotiation walk-away path remain."),
"14-scenario-personas-enterprises": (
 "welfare breakdown, flower stand/lot detail, unified sale-gate banner across livestock/milk/flower/grain, herd-work slice, field-card primitive, workspace tabs, ~75 code sentences.",
 "`scenario-prompts/36-sprayer-hygiene-farmer.md` and `99-seed-production-farmer.md` (Not supported); `93-minimum-input-flower-farmer.md` and `96-flower-zone-specialist-farmer.md` (Needs core work - no-cooler sale path, zone lot provenance)."),
"15-scenario-personas-business": (
 "typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices, desk KPI chrome, inbox receipt with state hash/NAV/entity refs.",
 "`scenario-prompts/81-pasture-grazing-lease-farmer.md` (Not supported); `88-hands-off-delegator-farmer.md` (Needs core work - auto-verify projection)."),
"16-testing-probes": (
 "proof receipt, envelope witness, call-id replay/conflict ledger, integrity \"Try it\" drawer with findings, provenance seal, honesty formatters.",
 "`testing_prompts/34-reservation-probe-farmer.md` (Needs core work - reservation band), `38-disaster-double-recovery-farmer.md` and `51-lens-seed-reconciler.md` (Not supported). The negotiation walk-away tool remains."),
}

for slug, (delivered, remaining) in status.items():
    p = os.path.join(root, f"partial_plan_of_attack-{slug}.md")
    txt = open(p, encoding="utf-8").read()
    if "## Wave status" in txt:
        print("skip", slug)
        continue
    anchor = "\n## Why these belong together"
    assert anchor in txt, slug
    block = (
        "\n## Wave status (2026-12-13)\n\n"
        f"- **Delivered in the wave run** (per the wave report): {delivered}\n"
        f"- **Still open in this area**: {remaining}\n"
        "- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.\n"
    )
    txt = txt.replace(anchor, block + anchor, 1)
    open(p, "w", encoding="utf-8").write(txt)
    print("updated", slug)
