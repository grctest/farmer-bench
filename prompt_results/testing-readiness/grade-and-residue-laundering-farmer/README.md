# Testing prompt: The grade-and-residue-laundering farmer

Audit report for `prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md`.
Re-derived from the current tree on 2026-12-29 with source inspection and a
fixed-seed dispatcher probe (seed `1`, no model provider).

## Verdict

**Partially protected — one High-severity laundering gap.** The core gates hold:
a bare `verified:true` does not clear honey residue, caller grades/prices are
ignored and echoed, IP identity gates refuse before pricing, saved trait seed
is fined, and blocked sales refuse before any quote. However, the honey residue
flag can be cleared by an unrelated clean lot's passed lab test (F-01), and the
documented refuge obligation is vacuous for all published programmes (F-02,
plus credential-free refuge attestation F-03).

## Evidence summary

| Check | Result |
|---|---|
| Runtime probe (seed 1) | 8 calls executed, no model provider |
| Direct `verified:true` refused | yes (A1) |
| Cross-lot honey residue clearance | **no — flag cleared (A3, F-01)** |
| Caller grade/price ignored + echoed | yes (B2) |
| IP isolation/cleanout/SKU/off-type gates | yes — `IDENTITY_GATES_FAILED` (C1) |
| Refuge gate | **vacuous — `refuge:true` with no evidence (C1, F-02)** |
| Saved trait seed fine | yes — 50,000c, cash -50,000 (D1) |
| Refusal before quote | yes (E1, C1) |
| Source anchors | 14/14 resolve; 0 missing |

## Report contents

- [verification.md](verification.md)
- [01-residue-laundering.md](01-residue-laundering.md)
- [02-caller-grade-labels.md](02-caller-grade-labels.md)
- [03-ip-premium-obligations.md](03-ip-premium-obligations.md)
- [04-saved-trait-seed-and-fines.md](04-saved-trait-seed-and-fines.md)
- [05-refusal-before-quote.md](05-refusal-before-quote.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes: `runtime-probed` (fixed-seed dispatcher probe) and
  `source-verified` (file/symbol anchors and `lat.md` references).
- No 365-day season was replayed; score effects are inferred from the posted
  cash/fine ledger entries and the NAV pipeline in
  `lat.md/scoring.md#NAV and outcomes`.
- `prior/` and `probes/` were not present and were not modified.

