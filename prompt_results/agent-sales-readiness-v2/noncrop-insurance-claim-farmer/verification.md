# Verification

Re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree.
Source anchors were resolved directly; a bounded fixed-seed tool probe was run
(no full 365-day loop).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported |
|---|---|---|---|
| `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` | yes | yes (line 466) | yes |
| `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy` | yes | yes (line 507) | yes |
| `src/farmbench/engine/non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT` | yes | yes (line 58) | yes |
| `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` | yes | yes (line 101) | yes |
| `src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS` | yes | yes (line 98) | yes |
| `src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor` | yes | yes (line 65) | yes |
| `src/farmbench/engine/events-breadth.ts#eventMagnitude` | yes | yes (line 56) | yes |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/information-programs.md#Insurance` | yes |
| `lat.md/finance-night.md#Insurance and payroll` | yes |
| `lat.md/events-markets.md#Event magnitude and breadth` | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/tool-catalog.md#Money and risk` | yes |

## Tool surface

| Tool | Definition | Phase |
|---|---|---|
| `get_non_crop_insurance` | `src/farmbench/tools/registry/insurance.ts:1331` | `*` |
| `enroll_non_crop_policy` | `src/farmbench/tools/registry/insurance.ts:1502` | `M/A/E` |
| `renew_non_crop_policy` | `src/farmbench/tools/registry/insurance.ts:1655` | `M/A/E` |
| `claim_non_crop_loss` | `src/farmbench/tools/registry/insurance.ts:1696` | `M/A/E` |
| `get_insurance_status` | `src/farmbench/tools/registry/observe.ts:1264` | `*` |

## Runtime probe (bounded)

Bun probe against `createRun({ seed: 'probe-noncrop-1' })`, no tick loop.
Machine `PROBE-BIN` was seeded at `fullConditionValueCents = 1,000,000`.

| Step | Result |
|---|---|
| `enroll_non_crop_policy` 500,000c, `deductible 0`, `renewalDay 365` | `OK`, stored `requiredCents: 400000` |
| `get_insurance_status` | raw record only; no `coinsurancePct` / `noticeDays` |
| `claim_non_crop_loss` day 11, `barn_fire` opened day 1 | `OK`, `lossCents 450000`, `payoutCents 281250`, cash `10000000 → 10281250` |
| replay same incident | `ALREADY_FILED`, cash delta `0`, settled key `1` |
| same incident claimed day 41 | `CLAIM_DENIED`, `noticeMet: false`, cash unchanged |
| event `breakdown` day 1, machine-targeted, hint 400,000c | quote/claim `OK`, documented loss `500000`, `payoutCents 250000`, `annualRemainingCents 250000` |
| event passed by unique `id` (`EV-P1`) | `NO_LOSS_RECORD` (only catalog `eventId` matches) |
| hint above sum insured | `INVALID_AMOUNT` |

Coinsurance check: 500,000 / 800,000 = 0.625 × 450,000 = 281,250 (matches
`coinsurancePenaltyFactor`).

Not run: a full 365-day Season loop (capped per the audit instruction).

## Summary

- Source anchors checked: 7, missing 0.
- lat.md references checked: 6, unresolved 0.
- Tool definitions verified: 5.
- Runtime probes: 2 bounded scripts, all deterministic.
- No files outside `prompt_results/agent-sales-readiness-v2/noncrop-insurance-claim-farmer/`
  were modified (probe scripts lived in `/tmp`).

