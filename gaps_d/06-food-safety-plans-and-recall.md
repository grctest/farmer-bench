# Gap 06 — Food-safety plans, GAP audits, and recall readiness

**Priority: P1** · Kind: compliance depth

FarmBench's food-safety layer is product-centric: residue tests, withdrawal periods, lot
traceability lineage, dairy tank cold chain with dump notices, chain-audit reports, and
verification checks. What is missing is the *program-centric* layer that modern buyers and
regulators actually audit: written preventive-control plans for processing lines, pre-harvest
GAP readiness, and the ability to execute a recall (trace forward, notify, cost it). Verified
absent: no `HACCP`/`FSMA`/`mockRecall`/`preventiveControl` handlers in `src/` (the only
`recall` hit is a comment about agent memory).

## What exists today (do not rebuild)

- Residue testing with fines, herd withdrawal gates, lot lineage via `traceabilityLotId`,
  matching-species withdrawal extension (`lat.md/compliance-trade.md` §Food safety).
- Dairy cold chain: tank temperature tick, failed-cold-chain dump notice
  (`lat.md/livestock.md` §Dairy and processing).
- Chain audits and verification checks that sample operator evidence
  (`lat.md/compliance-trade.md` §Chain audit and verification).
- Certification lifecycle with practice records, seeded audits, suspension
  (`lat.md/compliance-trade.md` §Certifications) — organic/welfare/grass-fed/CSA/pollinator
  programs (source: `tools/registry/certification.ts`).
- Value-added processing lines with capacity, shelf life, and expiry haircuts
  (`lat.md/crop-operations.md` §Value-added processing).
- Operations log capturing what operators filed (`lat.md/compliance-trade.md` §Records and
  logbooks).
- Inspection lottery and status notices at Night (`lat.md/finance-night.md` §Transfers and
  compliance).

## What is missing

1. **Preventive-control (HACCP-style) plans for processing lines.** Critical control points
   with monitoring records: cook/pasteurization temperature, cooling curves, acidification,
   metal detection, allergen changeover — each CCP has a limit, a monitor cadence, a
   corrective action, and a record that an audit samples. Value-added lines process lots but
   have no process-safety state (`lat.md/crop-operations.md` §Value-added processing).
2. **Process validation & deviation costs.** Out-of-limit CCP runs → hold lot, rework, or
   destroy with real cost; today only shelf-life expiry haircuts exist.
3. **Pre-harvest GAP readiness.** Water testing for wash/pack lines, worker hygiene training
   records, wildlife/dirty-equipment exclusion checks before harvest — partially adjacent
   (drift complaints, wildlife controls exist for *crop protection*) but not as audit-ready
   food-safety evidence.
4. **Mock recall / trace-forward drills.** Traceability lineage exists, but nothing grades
   the farm's ability to *find and pull* affected lots across inventory, sales, and buyers
   within a deadline, nor prices recall logistics and buyer/standing fallout.
5. **Finished-goods label accuracy.** Nutrition/ingredient/allergen label checks for
   value-added goods — specialty contract specs exist for raw lots
   (`lat.md/compliance-trade.md` §Specialty contracts), not for packaged goods.
6. **Food-safety certifications gating processing.** The certification system covers farm
   practices; nothing requires a processing-line certificate before selling finished goods.

## Why this matters for agentic evaluation

- **Documentation-as-gameplay**: the operations log already lets inspections sample agent
  evidence (`lat.md/compliance-trade.md` §Records and logbooks). Preventive-control records
  deepen that into daily multi-entry discipline — a long-horizon consistency test where
  missing one week's monitoring fails an audit months later.
- **Trace queries under pressure**: a recall drill is a bounded multi-tool investigation
  (which lots, which buyers, which dates) with a deadline — the kind of cross-domain
  retrieval task LLM agents are being evaluated for, grounded in real ledger/inventory state.
- **Prevention vs reaction pricing**: CCP monitoring costs money now; deviations cost more
  later — mirrors the existing calibration/upkeep-deferral tradeoff patterns
  (`lat.md/machinery-labor.md` §Inputs and upkeep).

## Implementation sketch

- **State**: optional `foodSafety` seam keyed by processing line: `planId`, CCP definitions
  (limit, monitor interval), monitoring records (bounded), deviation events, hold lots;
  plus `mockRecall` drill records (started day, lots found/missed, grade). Follow the
  value-added seam construction (`lat.md/state-seams.md` §Manure and advanced systems).
- **Night pass**: CCP due-check posts notices; an inspection draw (reuse inspection-lottery
  pattern — `lat.md/finance-night.md` §Transfers and compliance) samples monitoring records
  and charges fines when coverage is incomplete (mirror `recordsDue`/`operationsLogCoverage`
  — `lat.md/compliance-trade.md` §Records and logbooks).
- **Tools**: `file_food_safety_plan`, `record_ccp_monitoring`, `hold_lot`, `release_lot`,
  `run_mock_recall`, `get_food_safety_status` — registered in the compliance/documents group
  (`lat.md/tool-catalog.md` §Info, compliance, and systems).
- **Recall mechanics**: `run_mock_recall` walks `traceabilityLotId` lineage forward through
  inventory and sale postings (`lat.md/compliance-trade.md` §Food safety), grades
  completeness/time, and posts recall logistics cost; a failed drill docks counterparty
  reputation (`lat.md/community-welfare.md` §Counterparty reputation).
- **Labels**: finished-goods label check as a small table beside `CROP_PROTECTION_LABELS`
  (`lat.md/compliance-trade.md` §Documents and label constraints).
- **Catalog**: CCP templates per line type, monitoring intervals, fine bands — sourced/
  provisional (`lat.md/catalog-domains.md` §Registers).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/compliance-trade.md` §Food safety | Traceability/withdrawal primitives the drill builds on |
| `lat.md/compliance-trade.md` §Records and logbooks | Audit-samples-evidence pattern |
| `lat.md/compliance-trade.md` §Certifications | Application/audit/suspension lifecycle to add a processing cert |
| `lat.md/crop-operations.md` §Value-added processing | The lines/places CCPs attach to |
| `lat.md/finance-night.md` §Transfers and compliance | Night inspection/notice ordering |
| `lat.md/community-welfare.md` §Counterparty reputation | Where recall failure costs land |

**Absence check**: `rg '(HACCP|FSMA|mockRecall|preventiveControl|recall)' src/*.ts` → no implementation hits; `traceabilityComplete`/`chainAuditReport` remain the deepest existing food-safety tools.
