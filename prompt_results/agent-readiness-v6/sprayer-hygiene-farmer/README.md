# Sprayer-hygiene farmer — agent readiness v6 (current-source re-audit)

**Overall verdict: Partially functional** — technical support partial; persona economics **not verifiable** from source.

## Run context recorded for all evidence

No dispatcher run, `bun test`, check chain, CLI call, script, or live model provider was executed. No `seed`, `rulesetId`, or opening-scenario id was used because no probe was run; the audited horizon is the nominal 365-day `standard` season described in `lat.md/season-workflows.md`/`README.md`. Every material claim below is **source-verified** against the current tree, **committed-artifact** where it quotes the published reference, or **historical** where it mentions a prior audit. Nothing is **runtime-probed**.

## Technical support (source-verified)

`manage_sprayer` is a single `field_work` entry at phase `M/A/E` (`tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`, order 93.1). Its register/clean/rinsate/notify/inventory/status actions reach real engine functions (`engine/sprayer-hygiene.ts#registerSprayer|cleanSprayer|disposeRinsate|notifyPollinators|inventoryPesticide`) with record caps, unique ids, cash gating and balanced ledger postings via `pay()` (line 148). The advertised *production* effects are live: `changeoverReason` gates `createSprayWorkOrder` (`tools/registry-work-orders.ts:1471`), `recordSprayResidue` and `recordContamination` are called at spray completion (`engine/crop-operations.ts:984-997`), `sprayEfficacyMultiplier` feeds coverage efficacy (line 712), and `pollinatorNoticeActive` both gates bee outcomes (`engine/bees.ts:992,1493`) and applies a 0.9 efficacy debit on unnotified bloom sprays (`crop-operations.ts:717-720`). Label checks, complaint standing and Night inspection have live callers. Support is partial because of the identity and expiry-authority gaps below.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed. The published reference in `docs/reference/scripted-year-baseline.json` is a **committed-artifact** for the scripted driver, not this persona; seed 1 profitability or generic reference profitability does not establish persona profit.

## Severity counts

Critical 0 · High 2 · Medium 3 · Low 2

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Registration and loads | [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md) | Partially functional |
| 3 | Changeover | [stage-3-changeover.md](stage-3-changeover.md) | Partially functional |
| 4 | Rinsate | [stage-4-rinsate.md](stage-4-rinsate.md) | Fully functional (technical) |
| 5 | Pollinators and storage | [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md) | Partially functional |
| 6 | Label gates | [stage-6-label-gates.md](stage-6-label-gates.md) | Partially functional |
| 7 | Standing | [stage-7-standing.md](stage-7-standing.md) | Partially functional |
| 8 | Profit | [stage-8-profit.md](stage-8-profit.md) | Not verifiable |

## Top open issues

- **H-36-1:** `notifyPollinators` never validates `apiaryId`; `pollinatorNoticeActive` keys only on field/year/day — a bogus apiary id counts as bloom-spray coverage.
- **H-36-2:** `inventoryPesticide` seeds arbitrary free litres and shelf life; `storageEfficacyFactor` reads only the first matching product record, ignoring quantity and later lots.
- **M-36-3:** `recordContamination` is called without `machineId`, so `cleanSprayer` cannot clear the resulting field debit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
