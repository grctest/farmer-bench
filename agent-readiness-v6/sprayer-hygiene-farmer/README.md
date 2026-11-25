# Sprayer-hygiene farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, or runtime probe was executed.

## Technical support (source-verified)

Source-verified: `manage_sprayer` is one registered `field_work` mutation at `M/A/E` whose register/clean/rinsate/notify/inventory/status actions reach real engine seams with record caps, unique ids, cash gates and balanced ledger postings; exported schemas include every handler argument (verified in `input-schema-fallbacks.json`). Hygiene effects are live: `changeoverReason` gates `createSprayWorkOrder`, `contaminationByField` and `storageEfficacyFactor` feed `sprayEfficacyMultiplier` into `applySprayWorkOrder`, and `pollinatorNoticeActive` is consumed by both spray completion and the bee pollination gate. Drain/label complaints reach Night inspection and scoring. Gaps: registration does not verify a real machine, storage and notices can be seeded without purchase or apiary identity, and `cleanSprayer` clears contamination on every field. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed; efficacy-preserving cleanout value, fine avoidance and net profitability are unmeasured. The published reference is a committed artifact for the scripted driver, not this persona.

## Scope

The chemical-handling steward persona: sprayer registration, clean changeovers, legal rinsate disposal, pollinator notice and in-label applications, traced over a 365-day `standard` horizon. Pest-threshold strategy, fertility and marketing are out of scope. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; all non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, engine mutation, work-order booking/activation, Night inspection, observation, ledger/NAV and invariants. Searched all callers of hygiene, label, drift and complaint helpers. Prior audit reports were not used as authority. Labels: **source-verified**, **committed-artifact**, **historical**; nothing is **runtime-probed**.

## Severity counts

Critical 0; High 0; Medium 4; Low 0. Re-check live source because a concurrent remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Registration and loads | [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md) | Partially functional |
| 3 | Changeover | [stage-3-changeover.md](stage-3-changeover.md) | Partially functional |
| 4 | Rinsate | [stage-4-rinsate.md](stage-4-rinsate.md) | Partially functional |
| 5 | Pollinators and storage | [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md) | Partially functional |
| 6 | Label gates | [stage-6-label-gates.md](stage-6-label-gates.md) | Partially functional |
| 7 | Standing | [stage-7-standing.md](stage-7-standing.md) | Partially functional |
| 8 | Profit | [stage-8-profit.md](stage-8-profit.md) | Not verifiable |

## Top open issues


- **M-36-1 (Medium):** `registerSprayer` accepts any non-empty machineId without checking `state.machinery`.
- **M-36-2 (Medium):** `inventoryPesticide` seeds arbitrary free storage quantity/shelf life and `storageEfficacyFactor` reads only the first matching product record.
- **M-36-3 (Medium):** `notifyPollinators` does not validate `apiaryId` against a real apiary and `pollinatorNoticeActive` keys only on field/year/day, so a bogus apiary can count as coverage.
- **M-36-4 (Medium):** `cleanSprayer` resets the entire `contaminationByField` map, clearing contamination on unrelated fields.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
