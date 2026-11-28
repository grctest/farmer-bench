# Findings and fixes — partial-delivery-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

Ranking: **Critical** (money mint / state corruption), **High** (material compliance gap or economically exploitable), **Medium** (partial mechanic / hidden state), **Low** (localized drift), **Design** (specification or documentation divergence).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| PD-1 | Medium | SV | The prompt cites a standing helper that does not exist in current `reputation.ts` |
| PD-2 | Low | SV | `REGULATOR_COMPLIANCE_WEIGHT = 0.25` deliberately folds regulator standing into buyer prices |
| PD-3 | Design | SV | Several standing-related helpers exist across modules; only priced outlets converge on `getBuyerStanding` |

---

### PD-1 — Stale symbol citation: `reputation.ts#buyerStanding` (Medium) [SV]

**Where:** prompt §3.4/§4; engine/reputation.ts :18-411 (full export list); engine/apiary-quality.ts#buyerStanding :457-479; engine/buyer-standing.ts#getBuyerStanding :81-126

**Observed:** `reputation.ts` has no `buyerStanding` export. The same-named function in `apiary-quality.ts` scores honey buyer bands and is not used by general livestock/crop sale gates; the priced-sale authority is `getBuyerStanding`, which no prompt §4 line names.

**Impact:** An auditor following the citation verbatim cannot reach the real gate; misleading documentation, not a runtime bypass.

**Proposed fix (prose only):**

1. Correct the prompt/documentation citation to `buyer-standing.ts#getBuyerStanding` and `#buyerStandingBlock`, and link `apiary-quality.ts#buyerStanding` explicitly as the honey-band helper.
2. Add a doc note in `lat.md/community-welfare.md#Counterparty reputation` distinguishing the two.
3. If one symbol name is desired, re-export `getBuyerStanding` as `buyerStanding` from `buyer-standing.ts` (alias only, no second implementation).

**Cross-reference:** `lat.md/community-welfare.md#Counterparty reputation`.

---

### PD-2 — Compliance weight is 0.25, not neutral (Low) [SV]

**Where:** engine/buyer-standing.ts#REGULATOR_COMPLIANCE_WEIGHT :60, #regulatorComplianceFactor :63-72, #getBuyerStanding :100-116

**Observed:** Factor is exactly 1 at regulator score 50 (neutral baselines preserved) and multiplies price/terms downward below 50. Caller input cannot raise it. `lat.md/community-welfare.md#Counterparty reputation` documents this design.

**Impact:** Prompt expectation is stale; no exploit exists because the factor is downward-only.

**Proposed fix (prose only):**

1. Documentation-only: restate the expectation as 'bounded, downward-only compliance weight' and keep the factor (removing it would make regulator standing write-only again).

**Cross-reference:** `lat.md/community-welfare.md#Counterparty reputation`.

---

### PD-3 — One accessor is a convention, not a type-level guarantee (Design) [SV]

**Where:** engine/buyer-standing.ts#getBuyerStanding, engine/reputation.ts#reputationPriceMultiplier, engine/apiary-quality.ts#buyerStanding, tools/registry/direct-channels.ts clampStanding helpers

**Observed:** Reviewed priced outlets (spot, direct, elevator, specialty/forward) all resolve admission through `getBuyerStanding`/`buyerStandingBlock`; the other helpers are rate functions or domain-specific band builders. No blacklisted buyer was found priced by an alternate path.

**Impact:** Future sale handlers could bypass the convention silently.

**Proposed fix (prose only):**

1. Export a single `priceBuyerTerms(state,buyerId)` wrapper returning `priceMultiplier`, `termsMultiplier`, `blacklisted` and `deliveryMissPenaltyCents`, and require sale handlers to use it.
2. Add a code-search check that no sale handler imports `reputationPriceMultiplier` directly.

**Cross-reference:** `lat.md/community-welfare.md#Counterparty reputation`.

---

## Now fixed / resolved since the 2026-11-27 report

No prior finding was resolved: the stale citation, 0.25 weight and convention-only accessor all persist in current source (source-verified on re-run). Separately, a related livestock-sale fix is recorded in the `withdrawal-subset-farmer` folder (committed-artifact `b22a8a34`); it does not change these standing findings.

## Verified as guarded (fixes must not break these)

- Fractional head rejected; integer write-down conserves value exactly [RP] (`livestock-value.ts:129-177`).
- Over-request capped at available head; zero head yields zero value [RP].
- `buyerStandingBlock` precedes pricing in `sell_spot`, direct channels and elevator fills.
- Boundary rejections return unchanged state and remain retryable via dispatcher idempotency.
