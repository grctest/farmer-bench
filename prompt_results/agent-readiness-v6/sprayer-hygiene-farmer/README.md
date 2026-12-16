# Sprayer-hygiene farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** `manage_sprayer` (register/clean/rinsate/notify/inventory/status) is one provider-visible tool; changeover, residue, rinsate, pollinator notices and label gates are wired into spray booking/completion. Two High trust holes remain: pollinator notices accept an unknown apiary (`H-36-1`), and stored pesticide can be entered at a zero caller unit cost with no link to real inventory (`H-36-2`).
- **Economic viability:** **not established**. No 365-day spray season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Registration and loads | Partial (`H-36-2`) | [02-registration-and-loads.md](02-registration-and-loads.md) |
| 3 | Changeover | Partial (`F36-02`) | [03-changeover.md](03-changeover.md) |
| 4 | Rinsate | Pass | [04-rinsate.md](04-rinsate.md) |
| 5 | Pollinators and storage | Partial (`H-36-1`) | [05-pollinators-and-storage.md](05-pollinators-and-storage.md) |
| 6 | Label gates | Pass | [06-label-gates.md](06-label-gates.md) |
| 7 | Standing | Pass (source) | [07-standing.md](07-standing.md) |
| 8 | Profit | Not established | [08-profit.md](08-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
