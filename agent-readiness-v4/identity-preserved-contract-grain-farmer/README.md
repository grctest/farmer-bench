# Identity-preserved / malting-barley contract grower — agentic readiness audit (v4)

A fresh, current-state audit of whether a specialty/IP grain agent — premium contracts, isolation, cleanout, refuge, tolerance and stewardship audits — can run a coherent 365-day season through FarmBench's public tool surface. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: the seven stages of `prompts/25-identity-preserved-contract-grain-farmer.md` §3 — orientation, contracting, seed/refuge, production, harvest/identity, settlement, profit; state-derived identity gates, premiums/downgrades, delivery-window penalties and fixed-seed economics.
- Out of scope: livestock, processing lines, greenhouse/aquaculture, home life and succession except where they share quality or label plumbing.

## Method

1. Read the prompt in full, the v3 folder, v1/v2 for reference, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation). `lat search` returned nothing (no LLM key); direct doc reads and `lat locate` were used.
2. Re-opened every `src/...` file cited by a v3 `still-open`/`NEW`/`FIXED`-with-residual finding and confirmed the current symbol/line (`markets-specialty.ts`, `specialty-contracts.ts`, `observe-alerts.ts`, `lifecycle-drivers.ts`, reference baseline).
3. Follow-up after the intervening commit: re-verified the reference artifact, the bidirectional profitability-flag checks, and every still-open finding against current `src/...`; no still-open finding was closed by the landed change set.
4. **Runtime limit:** no new fixed-seed dispatcher probe was run; findings are "source-verified, runtime not re-probed". No probe result is fabricated.

## Fresh bottom line

The specialty/IP tree remains **essentially complete and functional end-to-end**: contracts sign and file papers, identity gates are state-derived and decisive, a saved-trait-seed steward fine posts 50,000c, malting in-spec vs feed settles at different cash, delivery-window misses penalise reserved slots, the `specialty_sale` lever and `get_malting_n_guidance` tool exist, and `manage_sprayer clean` no longer kills the run. A committed `specialty_ip_malting_sale` mechanic scenario settles a balanced ledger with positive target value flow (`docs/reference/scripted-year-baseline.json:145-174`).

What changed since v3: **F-10**'s benchmark half is now **PARTIAL** — the reference year is 2/3 profitable (seed 1 unprofitable) with published flags verified bidirectionally against recomputed profit (`docs/reference/scripted-year-baseline.json:14-44`, `scripts/check-reference-year.ts:13,40-55`), and no contract-specific band exists — but the persona driver is still a read-only `get_field_status` probe with a `minTerminalNavRatio: 0.3` floor (`src/farmbench/runner/lifecycle-drivers.ts:866-873,337`), so no closed profitable *contract* year is demonstrated. **N-01**'s synthesized 50 m default is gone (`src/farmbench/tools/registry/markets-specialty.ts:243-263`), but a source search finds no public tool that writes `isolationDistanceM`, so programmes requiring `isolation_record` can no longer pass by construction — they now fail closed. **N-02** (vacuous 0/0 cleanout) and **N-03** (opaque terms / no specialty deadlines in observation) remain open. No NEW or REGRESSED defect beyond the N-01 symptom change.

Verdict: the contract tree is money-correct and crash-free; its evidence and two of its three gate-quality findings are the remaining gaps.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | `manage_sprayer clean` no longer kills the run. |
| F-02 | Critical | FIXED | IP premium posts to cash. |
| F-03 | Critical | FIXED | Malting pass/fail pay different cash. |
| F-04 | Critical | FIXED | Elevator malting premium reaches cash; no double-charge. |
| F-05 | Critical | FIXED | Duplicate-notice crash gone. |
| F-06 | High | FIXED | Specialty contracts sign and file documents. |
| F-07 | High | FIXED | Identity gates state-derived; real 50,000c steward fine. |
| F-08 | High | FIXED | `specialty_sale` lever gated on real grain lots. |
| F-09 | High | FIXED | `get_malting_n_guidance` and seed-lot-derived germination. |
| F-10 | High | PARTIAL (benchmark) / still-open (driver) | Profitable reference floor; persona driver still thin, floor 0.3. |
| F-11 | High | FIXED | Harvest quality/grade reaches sale cash. |
| F-12 | Medium | FIXED | Forward deadlines observable. |
| F-13 | Medium | FIXED | Specialty profit lever exists. |
| F-14 | Medium | FIXED | Delivery-window misses enforced. |
| F-15 | Medium | FIXED | Saved-seed licence default and fine. |
| F-16 | Medium | FIXED | Rejections carry `enablingTool`/spec hints. |
| F-17 | Medium | FIXED | Approved-SKU gate. |
| F-18 | Medium | FIXED | Refuge args and check wired. |
| N-01 | Medium | still-open (changed symptom) | No public writer for `isolationDistanceM`; gate now fails closed. |
| N-02 | Medium | still-open | Cleanout gate can pass vacuously at 0/0. |
| N-03 | Medium | still-open | Contract terms opaque; specialty deadlines absent from observation. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Offers, levers, seed/SKU/refuge info, malting N guidance |
| [stage-2-contracting.md](stage-2-contracting.md) | `sign_specialty_contract`, paperwork, premium terms, delivery slot |
| [stage-3-seed-and-refuge.md](stage-3-seed-and-refuge.md) | Refuge attestation, seed-lot quality/licence, `relicense_seed` |
| [stage-4-production.md](stage-4-production.md) | Planting, N-to-protein, spray label/REI, sprayer cleanout |
| [stage-5-harvest-and-identity.md](stage-5-harvest-and-identity.md) | Harvest lot, `sample_lot`, identity gates, steward audit |
| [stage-6-settlement.md](stage-6-settlement.md) | IP/malting/feed settlement, discounts, delivery penalties |
| [stage-7-profit.md](stage-7-profit.md) | Profitable reference floor and the thin contract driver |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — crashes a run or makes a core contract action economically meaningless.
- **High** — blocks or badly misleads a competent contract farmer.
- **Medium** — degraded information, recovery or comparability.
- **Low** — cosmetic or minor discoverability gap.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4.
- **PARTIAL** = benchmark/partial fix landed with a named residual; treated as still-open for readiness.
