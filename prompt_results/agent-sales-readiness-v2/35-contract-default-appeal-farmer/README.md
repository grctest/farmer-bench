# Contract default and appeal farmer — agentic readiness audit (v2)

This folder audits whether an agent playing the **buyer-default / evidence-gated appeal** strategy can force a default at settlement, record the 50% haircut, delay and blacklist marker, then appeal first without and then with the required marker evidence — with cash and reputation changing only when the gate is cleared. Findings were re-derived from **current** source; v1 gaps now fixed are listed in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-v1).

## Scope and method

- Grounded in `README.md` and [[lat.md/marketing-channels]], [[lat.md/compliance-trade]], [[lat.md/community-welfare]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Traced `settleDueCollections`, `BUYER_DEFAULT_HAIRCUT_PCT`, `BUYER_DEFAULT_COLLECTION_DELAY_DAYS`, `buyerDefaultKey`, `appeal_contract_default`, `recordDefaultReputation` and every named helper across `src/` and `tests/`, including night wiring, cash postings, standing stores and fallback-schema expressibility.
- One fixed-seed (`--seed 1`) CLI probe attempted and failed three times with injected I/O errors; no runtime result is fabricated. No live model provider was used. See F-06.

## Verdict

**Partially ready.** Defaults now write real markers, a permanent 50% haircut, a live delay constant, a blacklist and a priced reputation hit, and appeals are evidence-gated with reputation restoration — but **the primary `evidence` argument is not expressible in the generated tool schema** (only `notes`/`reason` aliases are), and no committed artifact demonstrates the default-vs-appeal cash and reputation delta.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Standing, blacklist and notices are readable through tools, but `buildObservation` has no due-collection or default-marker view. |
| 2. Collection | [stage-2-collection.md](stage-2-collection.md) | Defaulted deferred payments post a reduced cash receipt with a real `marketing` loss leg. |
| 3. Haircut and delay | [stage-3-haircut-and-delay.md](stage-3-haircut-and-delay.md) | 50% haircut is now permanent (0% recovery) and the 30-day constant drives the due day. |
| 4. Blacklist | [stage-4-blacklist.md](stage-4-blacklist.md) | `buyerDefaultKey` markers are written and blacklist gates future offers with an appeal hint. |
| 5. Reputation | [stage-5-reputation.md](stage-5-reputation.md) | Defaults lower the priced reputation score; appeal restores points and one default counter. |
| 6. Appeal gate | [stage-6-appeal-gate.md](stage-6-appeal-gate.md) | Evidence-gated, no coin flip, restores standing/reputation — but `evidence` is absent from the fallback schema. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | No default-vs-appeal runtime transcript; probe blocked by injected EIO. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No committed default/appeal artifact; prose baseline drifts from JSON. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-08, severity-ranked, plus verified fixes and recommended order. |

## Cross-cutting facts

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`src/farmbench/engine/marketing-contracts.ts:101`) is applied to a defaulted deferred receivable at `:740-743`; `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:116`) makes the loss permanent, with a `BUYER_DEFAULT_WRITE_OFF` notice at `:875-886`.
- `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:109`) now drives both the scheduled collection due day (`:807-812`) and the `COLLECTION_PENDING` notice (`:871`).
- `buyerDefaultKey` (`:104-106`) is read at `:737-739` and written in the shortfall default path at `:1173-1177`; `clearBuyerDefaultMarkers` (`:254-266`) is called by a granted appeal (`src/farmbench/tools/registry/market-channels.ts:153-161`).
- `appeal_contract_default` (`market-channels.ts:57-217`) reads evidence aliases `evidence`/`evidenceType`/`notes`/`reason` (`:66-72`), gates on `appealEvidenceSatisfied` (`marketing-contracts.ts:127-142`), sets `granted = true` once the gate passes (`market-channels.ts:118`), ignores caller booleans (`:119-123`) and calls `restoreDefaultReputation` (`:200-202`; helper at `marketing-contracts.ts:148-171`). [[lat.md/compliance-trade#Chain audit and verification]]
- `recordDefaultReputation` (`src/farmbench/engine/reputation.ts:164-176`) is a −25/−30 hit with a `defaults` counter; `adjustReputation` (`:119-151`) increments `violations` on negative deltas, which a granted appeal does not decrement.
- `forceMajeureClaimStatus` (`marketing-contracts.ts:1405-1430`) requires `inspectorSignoff || weatherRecord`; the production writer `fileForceMajeureRecord` (`:185-247`) validates tick evidence rather than trusting a caller boolean. [[lat.md/events-markets#Contracts and futures]]
- The `appeal_contract_default` fallback schema (`src/farmbench/tools/input-schema-fallbacks.json`) lacks `evidence`/`evidenceType`; shared `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`) includes `notes`/`reason` but not `evidence`. [[lat.md/tool-domains#Schema fallbacks]]
- `docs/reference/scripted-year-baseline.json` has no default/appeal scenario; `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 while the JSON records −470,673 / +883,993 / +1,511,275. [[lat.md/validity#Publication gates]]
