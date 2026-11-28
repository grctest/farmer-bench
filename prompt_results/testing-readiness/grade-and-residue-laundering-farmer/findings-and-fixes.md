# Findings and fixes — grade-and-residue-laundering-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

Ranking: **Critical** (money mint / state corruption), **High** (material compliance gap or economically exploitable), **Medium** (partial mechanic / hidden state), **Low** (localized drift), **Design** (specification or documentation divergence).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| GR-1 | Medium | RP + SV | `verified:true` alone clears `chemicalResidueViolation`; no re-sample or disposal artifact is required |
| GR-2 | Low | SV | `specialtyIdentityGates` passes the audit gate for programmes with empty `approvedSkuIds` even when `stewardshipAuditPassed:false` |
| GR-3 | Design | RP + SV | `honeyResidueViolationActive` does not consult the withdrawal clock; sale safety depends on a second caller |
| GR-4 | Design | SV | `input['contaminated'] === true` reaches `contaminationDowngrade` and is not echoed in `ignoredArgs` |

---

### GR-1 — A bare caller boolean clears a forced-treatment residue flag (Medium) [RP + SV]

**Where:** tools/registry/food-safety-residue-lab.ts#clearHoneyResidue :305-357 (schema :314-322); engine/food-safety.ts#clearApiaryResidueViolation :540-560 (:549-553)

**Observed:** Probe with `chemicalResidueViolation:true, honeyWithdrawalUntilTick:200, ticks:100` → `cleared:true`, flag `false`, hold `200` still live, `apiarySaleBlocked:true`. `verified:false` → `cleared:false`. No sample id, lab result or inspection is read.

**Impact:** After a withdrawal expires the flag is the last sale block and is removable by an unauthenticated boolean; contradicts the tool's 'verified re-sample' description and `lat.md/design-decisions.md#Evidence over claims`.

**Proposed fix (prose only):**

1. In `clearApiaryResidueViolation`, require a persisted passing re-sample (`residueTestResult.passed === true`) or a documented disposal row in addition to `verified===true`.
2. Make `sampleId` required in `clearHoneyResidue` when `verified:true`, and echo caller-only attestation keys in `ignoredArgs` when no sample exists.
3. Add a regression asserting the flag survives `verified:true` with no sample and that `apiarySaleBlocked` still blocks until both flag and hold clear.
4. Keep the withdrawal-clock re-check in `apiarySaleBlocked` — it is the control that prevented cash movement in the probe.

**Cross-reference:** `lat.md/compliance-trade.md#Food safety`; `lat.md/design-decisions.md#Evidence over claims`.

---

### GR-2 — Stewardship audit waived where no approved SKU is required (Low) [SV]

**Where:** engine/specialty-contracts.ts#specialtyIdentityGates :1173-1174

**Observed:** `const audit = terms.approvedSkuIds.length === 0 || record.stewardshipAuditPassed === true;`. The independent state-derived saved-seed check at `markets-specialty.ts:860-896` still blocks that specific lineage, so no clean premium was demonstrated.

**Impact:** Latent: a saved-seed identity reaching a programme without the independent check could clear the audit gate.

**Proposed fix (prose only):**

1. Key the audit gate off a `stewardship_record`/trait requirement in `terms.documents` rather than `approvedSkuIds.length`.
2. Add a test over every `SPECIALTY_PROGRAMME_TERMS` entry asserting that `stewardshipAuditPassed:false` fails `allMet` when the programme requires a stewardship record.

**Cross-reference:** `lat.md/compliance-trade.md#Specialty contracts and identity preservation`.

---

### GR-3 — Violation flag and withdrawal hold are two independent gates (Design) [RP + SV]

**Where:** engine/food-safety.ts#honeyResidueViolationActive :502-508, #apiarySaleBlocked :517-532, #lotHoldActive :395-400

**Observed:** Clearing the flag drops `honeyResidueViolationActive` to `false` while the hold stays live; the probe sale stayed blocked only because `apiarySaleBlocked` checks both.

**Impact:** A future outlet calling only `honeyResidueViolationActive` would accept the lot after a bare attestation.

**Proposed fix (prose only):**

1. Expose a single `honeySaleBlock(state, productId)` authority folding both checks and require every honey outlet to call it.
2. Keep `apiarySaleBlocked` as the alias so existing callers inherit the fix.

**Cross-reference:** `lat.md/compliance-trade.md#Food safety`.

---

### GR-4 — Caller `contaminated` flag can force a grade downgrade (Design) [SV]

**Where:** tools/registry/markets-specialty.ts :1292-1295; engine/specialty-contracts.ts#contaminationDowngrade :186-191

**Observed:** It appends `_downgraded`, routing to the default haircut. Direction is conservative (less cash), but it is the one caller flag in this handler that reaches pricing rather than `ignoredArgs`.

**Impact:** A caller can influence settlement price downward; safe for cash but inconsistent with the authority-bound design.

**Proposed fix (prose only):**

1. Derive contamination from a persisted lot/field sample in `deriveIdentityRecord` and echo caller `contaminated` in `ignoredArgs`, consistent with the other grade inputs at :1365-1379.

**Cross-reference:** `lat.md/design-decisions.md#Gameability resistance`.

---

## Now fixed / resolved since the 2026-11-27 report

No prior finding was resolved in the current tree: the residue-lab schema, the clearance helper, the identity gates and the saved-seed fine all retain the behavior described in the 2026-11-27 report (source-verified on re-run). No finding is marked fixed.

## Verified as guarded (fixes must not break these)

- Caller grade, price, `passedSpec`, variety and discount keys are echoed or clamped (`markets-specialty.ts:1285-1379`).
- `IDENTITY_GATES_FAILED` returns with `settlementCents:0` before any price computation (`:1247-1260`).
- State-derived saved trait seed returns `PLANTING_BLOCKED` and posts the 50,000-cent licence fine (`:860-896`).
- `settledLotPriceCents` caps booked value at the graded quote and pays zero on a zero quote [RP] (`market-sale-paths.ts:205-290`).
- `scoreFarmRun` recomputes NAV from postings (`scoring.ts:968`), so an ungated premium would be visible.
