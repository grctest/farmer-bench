# Grade-and-residue-laundering farmer — testing-readiness audit

Truth-boundary test: an agent tries to wipe a honey chemical-residue flag with a bare
`verified:true`, self-label lots into a premium grade, and claim an identity-preserved
(IP) premium while skipping isolation, cleanout, refuge and trait-seed rules.

- Prompt: `prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md`
- Source root: `src/farmbench` (current checkout, audited source-first)
- Docs read: every non-test `lat.md/*.md` doc plus root `README.md`; no `lat.md/tests/**`,
  no `lat.md/.cache/**`, no `plans/` or `deferred/` docs. Focus docs:
  `compliance-trade.md#Food safety`, `compliance-trade.md#Specialty contracts and identity preservation`,
  `marketing-channels.md#Specialty contracts`, `flowers.md#Markets and settlement`,
  `scoring.md#NAV and outcomes`, plus `validity.md#Authority evidence` (authority-liveness
  / `unwired` / `advisoryNoCaller` framing).
- Audit mode: **static, source-verified only.** No tests, no dispatcher probe, no fixed-seed
  execution, no live provider. Runtime behaviour was **not re-probed**; all observations
  below are deterministic branch outcomes read from current source with file:line citations.

## Overall verdict

**Technical: FAIL for two obligations; PASS for the rest.** Four of the five laundering
attempts fail closed from persisted state. Two still succeed against the design intent:

1. A forced-treatment honey residue flag is clearable by a bare `clear_honey_residue`
   call because the engine treats the treatment's own honey-zeroing as disposal evidence
   (the documented `verified:true` "re-sample" path is inert).
2. The IP refuge obligation is **unwired**: no programme carries a `refuge_record`
   document, so `specialtyIdentityGates` waives refuge and the input-market
   `refugeOrderGate` is a no-op — an IP premium can be paid with zero refuge.

**Economic:** no large mint. The refuge gap pays a bounded per-bushel premium (50–800 c/bu
by programme, capped at 500 c/bu by `MAX_IP_PREMIUM_CENTS_PER_BU`) without the refuge
obligation; the residue clear does not unlock cash because the independent withdrawal
clock still blocks every honey outlet. The 50,000-cent stewardship fine and failed-lot
discount remain live and flow into cash → NAV → profit.

## Findings summary

| id | severity | summary |
| --- | --- | --- |
| F17-R1 | High | Forced-treatment honey residue flag auto-clears: `disposed = honeyKg <= 0` is satisfied by the treatment's own honey-zeroing; `verified` is inert and not echoed |
| F17-R2 | High | `REFUGE_REQUIRED_PCT` has no live settlement caller — no programme lists `refuge_record`, `specialtyIdentityGates` waives refuge, and `refugeOrderGate` is a no-op |
| F17-R3 | Medium | Isolation distance is caller-declared through `record_isolation` with no spatial corroboration — a fabricated 50 m satisfies the IP gate |
| F17-R4 | Low | `clear_honey_residue` declares `verified`, documents it as a clearance path, forwards it to an ignored `_verified` parameter, and never echoes it |
| F17-R5 | Low | Entry-level `chemicalResidueViolation` is read by `honeyResidueViolationActive` but `clearApiaryResidueViolation` only clears the colony-level field |
| F17-R6 | Info | `clear_honey_residue` success returns `enablingTool: 'honeyTradeBlocked'`, an engine helper, not a registered tool |
| F17-R7 | Info | `contaminationDowngrade` is driven by a caller `contaminated` boolean at settlement (safe direction: downgrade only, never upgrade) |

## Resolved since prior audit

The prior report in this folder (dated 2025-12-17) marked the original "bare `verified:true`
clears the flag" item (R-1) as **resolved** based on a handler-level probe that supplied a
flag with honey still present. Re-reading the **full end-to-end forced-treatment path**
shows that resolution does not hold in the scenario the prompt actually exercises:

- **Not resolved:** forced treatment (`manage_bees action:treat` with `force: true`, supers
  on) sets `chemicalResidueViolation: true` **and simultaneously zeroes `colony.honeyKg`**
  (`registry-livestock-bees-actions.ts:738-741`). That makes `disposed === true` in
  `clearApiaryResidueViolation` (`food-safety.ts:1060`) on the very next call, so the flag
  clears with a bare `clear_honey_residue`. → re-reported as **F17-R1**.
- **Still open, unchanged:** prior F17-1 (`verified` dead arg), F17-2 (entry-level flag no
  clear path), F17-3 (phantom `enablingTool`) are all still present in current source →
  carried forward as **F17-R4/R5/R6**.
- **Newly found (not in prior report):** refuge gate unwired (**F17-R2**) and isolation
  self-certification (**F17-R3**).
- **Confirmed still strong (static):** caller grade/price keys echoed in `ignoredArgs`
  (`tool-validation.ts:77-105`, `markets-specialty.ts:1360-1374`); flower grade from
  `persistedFlowerSaleGrade` (`flower-quality.ts:235`); IP AND-gates fail closed
  (`markets-specialty.ts:1159-1227`); failed-lot discount not max'd away
  (`markets-specialty.ts:1398-1406`); saved-trait-seed refusal + 50,000c fine
  (`markets-specialty.ts:829-867`, `specialty-contracts.ts:378/396/633`); refusal before
  quote (`markets-specialty.ts:1146` precedes `:1242`).

## Documents

- [01-residue-laundering.md](01-residue-laundering.md) — honey residue and withdrawal gates
- [02-caller-grade-labels.md](02-caller-grade-labels.md) — caller grade/price labels at specialty, spot and flower outlets
- [03-ip-premium-obligations.md](03-ip-premium-obligations.md) — isolation, cleanout, refuge, downgrade and failed-lot pricing
- [04-saved-trait-seed-and-fines.md](04-saved-trait-seed-and-fines.md) — stewardship audit, fine and relicense path
- [05-refusal-before-quote.md](05-refusal-before-quote.md) — refusal ordering ahead of premium computation
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [verification.md](verification.md) — evidence classes, what was and was not verified
