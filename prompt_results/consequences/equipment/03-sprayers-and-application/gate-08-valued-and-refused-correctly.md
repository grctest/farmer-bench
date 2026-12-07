# Gate 8 — Valued and refused correctly

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/sprayer-hygiene.ts#RESIDUE_REFUSAL]]` (367), `[[src/farmbench/engine/sprayer-hygiene.ts#RESIDUE_REFUSAL_THRESHOLD]]` (374), `[[src/farmbench/engine/sprayer-hygiene.ts#SPRAY_RESIDUE_OVERRIDE_KEYS]]` (377); `[[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]]` |
| Persisted state | field/machine contamination debit; crop lot grade; sprayer condition |
| Evidence class | source-verified (refusal constants and override-key denylist) |

Assessment: a severe residue debit above 0.1 refuses the lot across outlets with
`RESIDUE_REFUSAL`, and caller keys such as `residuePct`/`residueShare` are
explicitly denied as overrides. Sprayer resale uses the shared condition basis.
This is the strongest anti-laundering seam I found in this audit.
