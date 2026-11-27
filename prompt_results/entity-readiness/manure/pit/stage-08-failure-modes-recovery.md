# Stage 08 — Failure modes and recovery — manure pit

Gate classification: **Rejection codes Pass; Recovery Partial (F-02, F-03, F-08)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: overflow fine + dated notice, level clamped | `manure-storage.ts:382-408` |
| source-verified: missed collection notice once/year | `waste-system.ts#advanceWasteNightTick:315-345`; caller `collect_waste` at `tools/registry/operations.ts:131-170` |
| source-verified: dead-stock deadline 24–72 h and compounding | `waste-system.ts:42-44,196-206`; `livestock-husbandry.ts:1415,1448` |
| source-verified: setback/winter breach is non-destructive | `tools/registry/manure.ts:429-540`, efficacy cut + `recordViolation` |
| source-verified: insufficient spreader/inventory and forged nutrient inputs | `applyManure:216-238` integer/acre checks; `:289-301` ignores caller AU; `:367-395` state-derived calculation |
| source-verified: all rejection codes registered | `tools/tool-codes.ts` contains `NOT_FOUND`, `INSUFFICIENT_INVENTORY`, `RECORD_CAP_EXCEEDED`, `VALIDATION_ERROR`, `NOT_READY`, `UNKNOWN_FIELD`, `CAPACITY_EXCEEDED`, `UNSUPPORTED`, `SALE_REQUIRES_LIEN_RELEASE`, `UNKNOWN_PRODUCT` |

## Full implementation trace

Public tool/action: `manage_manure`, `apply_manure`, `sell_bulk_lot`, `file_report`, `collect_waste`, `contain_spill`, `perform_animal_care action:dispose`.

Schema/registration: registered codes map to `rejected` via `DOMAIN_REJECTION_CODES`; `dispatcher.ts:1430-1440` converts unregistered codes to `HARNESS_ERROR` — none of the manure/waste handler codes are unregistered.

Availability: rejections leave `state` unchanged (handlers return the input state in failure arms); no cash/nutrient is minted on a guard path.

Handler → engine mutation: overflow posts a fine but destroys the excess mass (clamped level) with no spill record; repeated sell exploits the double-credit path (F-02); repeated application double-debits facility mass (F-03).

Scheduler/Night: collection miss and spill penalties post at `lending-night.ts:166` / `automation.ts:262`; MMP late penalty at `:124`.

Observation/alert: rejection `data` is specific (required kg, available kg, acres, due year), enabling tool present only for MMP filing and lien release.

Ledger/NAV/settlement: guard paths post nothing; success paths post once, except the sell-lot double posting.

Invariants: integer kg and record caps enforced; forged `animalUnitCapacity` is ignored and echoed in `ignoredArgs`.

Evidence class: source-verified; no runtime probe.

## Conclusion

Every enumerated failure mode has a specific, non-destructive rejection or a priced consequence, and no guard path mints cash or nutrients. Recovery is incomplete: an overflowing pit has no actionable enabling tool in observation, the `hauls` cap is permanent, and a double-sell path mints cash.
