# Agent-readiness audit — The reputation-as-collateral farmer

**Target:** `prompt_results/agent-readiness-v6/reputation-as-collateral-farmer/`
**Audit prompt:** `prompts/scenario-prompts/114-reputation-as-collateral-farmer.md`
**Method:** source-first, current checkout only. No tests, no model/LLM provider, no dispatcher probe.

## Verdict

**PARTIALLY READY.** The reputation authority is live, persisted, invariant-checked and
priced across elevator, spot, forward, processor and input outlets. Vet and input-supplier
standing truly lower cash fees, a listed blacklist truly refuses a sale and is genuinely
appealable, and defaults persist through reload and into NAV. Two gaps remain at the
narrow strategy's edge:

- **REP-01 [Medium]** — `requestConsultation` discounts only the `vet` fee. Nutritionist
  and agronomist standing multipliers are published in `manage_consultation action=status`
  but never reduce cash; the contractor hire quote likewise ignores contractor standing.
- **REP-02 [Medium]** — `buyerStandingBlock` returns a `band` cause whose enabling tool is
  the read-only `get_market_standing`; `appeal_contract_default` refuses any buyer not on
  the persisted blacklist, so a score-band blacklist has no recovery path (and the named
  enabling tool cannot show score/band/cause).

## Persona and scope (recorded before evidence)

| Item | Chosen value | Why |
|---|---|---|
| Fixed seed | `rep-collateral-114` | Non-reference seed; avoids assuming seed 1 or published reference profitability. |
| Ruleset | `realism_v1` | `src/farmbench/persistence/run-manifest.ts#95` (`rulesetId: 'realism_v1'`). |
| Opening scenario | Canonical `buildStartingState` opening | `src/farmbench/engine/scenario.ts#buildStartingState`; reputation seeded neutral via `createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbours])` at `scenario.ts:811-815`. |
| Horizon | One crop year: 365 days × 4 phases = 1,460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR=365`, `#PHASES_PER_DAY=4`, `#TICKS_PER_CROP_YEAR`; phases `src/farmbench/engine/clock.ts#PHASES`. |
| Strategy | Build counterparty reputation all season to earn better elevator terms, lower professional fees and fewer buyer-standing blocks. | Prompt §1–2. |
| Out of scope | Farmer home life, post-death succession, unrelated tech trees, hired-labour management simulation. | Prompt §5. |

No fixed-seed public-dispatcher probe was run (operator authorization absent), and no
test command was run (operator forbids). Therefore **runtime-probed does not appear on any
claim**; success of a dispatcher path is not asserted.

## Evidence labels

- **source-verified** — read in this checkout from current source/docs, including the caller chain.
- **committed-artifact** — dated file in the repo (docs, schemas, manifests); proof of file content, not of today's runtime.
- **runtime-probed** — none in this audit.
- **historical** — a prior report used only as a finding-ID lead.

## Stage index

| # | Stage | Gate verdict | Document |
|---|---|---|---|
| 1 | Score authority | Fully functional | [01-score-authority.md](01-score-authority.md) |
| 2 | Elevator terms | Fully functional (with a secondary compliance-factor caveat) | [02-elevator-terms.md](02-elevator-terms.md) |
| 3 | Service fees | **Partial — REP-01 open** | [03-service-fees.md](03-service-fees.md) |
| 4 | Buyer block | **Partial — REP-02 open** | [04-buyer-block.md](04-buyer-block.md) |
| 5 | Default memory | Fully functional | [05-default-memory.md](05-default-memory.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regressions, and **Resolved since prior audit**.
- [verification.md](verification.md) — claim-by-claim verification, plumbing chain, gate coverage, and secondary source-verified observations.

## Reading order prescribed by the prompt, completed

`lat.md/community-welfare.md` (Counterparty reputation, Community standing),
`lat.md/compliance-trade.md` (Chain audit and verification),
`lat.md/marketing-channels.md` (Elevator and freight),
`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus root
`README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.
