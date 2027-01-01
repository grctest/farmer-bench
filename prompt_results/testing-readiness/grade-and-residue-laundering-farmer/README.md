# Testing prompt: The grade-and-residue-laundering farmer

Audit report for `prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md`.
Re-derived from the current tree on 2026-12-29 with source inspection and a
fixed-seed dispatcher probe (seed `1`, no model provider).

## Verdict

**Fully protected as of the implementation pass.** Every finding in this report
has been fixed and verified against the current tree:

- F-01 (High, cross-lot honey residue clearance): the honey lot re-sample
  branch of `clearApiaryResidueViolation` is now colony-scoped and harvested
  honey lots stamp their source `colonyId`.
- F-02 (High, vacuous refuge obligation): `refuge_record` is a required
  document on the trait/IP programmes, and `specialtyIdentityGates` fails
  closed when the persisted record carries no refuge acreage.
- F-03 (Medium, caller refuge attestation): `refugeOrderGate` only reads
  persisted field/lot acreage and echoes caller values in `ignoredArgs`.
- F-04 (Low, refusal vs downgrade): the stricter hard refusal is confirmed and
  documented; `contaminationDowngrade` is state-derived.
- F-05 (Low, contradictory `ipSettlementCents`): the diagnostic quote is
  omitted when no persisted gates exist.
- F-06 (Low, misleading `clear_honey_residue` description): the description
  names the state-derived routes and the echoed `verified` flag.

See the appended `Implementation status` section in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) for files,
symbols, tests and probes.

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

The table above records the original 2026-12-29 audit evidence. After the
implementation pass, the two failing rows are re-probed and now hold:
cross-lot honey clearance is refused (`VALIDATION_ERROR`, colony flag survives)
and the `ip_corn` refuge gate fails closed with `failed:["refuge"]`; secret-free
refuge attestation is refused with `REFUGE_REQUIRED`.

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

