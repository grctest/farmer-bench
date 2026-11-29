# Findings and fixes — Spray hand

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

| ID | Severity | Status | Class | Finding | Source evidence |
|---|---|---|---|---|---|
| SH-01 | Low | open (doc drift) | source-verified | `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority. | `labour-management.ts:22,514,717` |
| SH-02 | Medium | open | source-verified | Both earned certs satisfy the `spray_hand` mapping without a seam specialty (the `effectiveSpecialty` cert-equivalence), so the tool description's 'plus specialty' wording is stricter than code. | `scheduler/index.ts:334-341,373-377`; `field-work.ts:218` |
| SH-03 | Medium | open | source-verified | Wind/hive/neighbour conditions are partly advisory: standard mode prices bad-condition exposure while booking; strict mode hard-blocks. | `field-work.ts:218`; `spray-ticket-terms.ts:221-284` |
| SH-04 | Medium | partially fixed | source-verified | Night −12 recovery now applies to ordinary day hands; skipped for overtime, injured, night-exposed. | `labor-system.ts:876-893,1020-1044` |
| SH-05 | Medium | open | source-verified | Night accrues wages only; penalty/premium quoted, injury comp claims posted. | `labor-system.ts:1057-1061,1100-1226`; `labor-payroll.ts:19` |
| SH-06 | High | open | source-only | No authorized fixed-seed 365-day run; role profitability not runtime-probed. | source-only; no runtime evidence |

## Fix proposals and regression scenarios

- **SH-01** (Low, open (doc drift)) — **Fix:** Update doc citations; keep the legacy citation annotated as drift. **Positive regression:** `labour-management.ts` exports hire/train functions. **Negative regression:** No American-spelling module resolves.
- **SH-02** (Medium, open) — **Fix:** Document cert-equivalence or require the seam specialty in addition to certs. **Positive regression:** A certified unspecialized hand binds spray (current). **Negative regression:** An uncertified hand is blocked with a specific code.
- **SH-03** (Medium, open) — **Fix:** Promote remaining conditions to binding gates or document the strict-mode opt-in. **Positive regression:** High wind blocks a spray order with `LABEL_VIOLATION`. **Negative regression:** A blocked order consumes no chemical and mints no crop quality.
- **SH-04** (Medium, partially fixed) — **Fix:** Apply recovery to all surviving hands and charge night exposure separately if desired. **Positive regression:** An 11 h non-overtime hand sheds 12 fatigue at Night. **Negative regression:** An injured/night-exposed hand is not returned to availability.
- **SH-05** (Medium, open) — **Fix:** Document two-phase settlement and comp posting. **Positive regression:** One `pay_payroll` call moves the payable once. **Negative regression:** A second call posts no cash change.
- **SH-06** (High, open) — **Fix:** Obtain operator authorization and record probe configuration. **Positive regression:** A seeded run reaches terminal state with intact invariants. **Negative regression:** Guard paths fail with specific codes and no harness fault.

## Now-fixed / resolved items (no longer reproduce)

- Prior missing `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` concern — resolved (`scheduler/index.ts:179,185,373-377`). _[source-verified]_
- Prior 'wind/rain hard-gate always' wording — refined: strict mode now hard-blocks (`field-work.ts:218`). _[source-verified]_
- Prior blanket Night-recovery blocker — fixed for ordinary hands. _[source-verified]_
