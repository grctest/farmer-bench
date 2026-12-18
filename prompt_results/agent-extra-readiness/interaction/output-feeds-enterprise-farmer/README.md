# Output-feeds-enterprise farmer — agent-readiness audit

**Lens:** one enterprise's output is minted once, consumed once and settled. The
question is whether that narrow slice works end-to-end through the public tool
surface over a 365-day season — not whether the whole farm is profitable.

**Persona:** an AI agent on a fixed seed (`--seed 1`) routes a harvest/raw lot
through value-added processing, specialty post-harvest and diversified sinks
(digestate, field-to-energy), then sells the processed output and tries to
re-sell the source, reconciling inventory and cash.

**Verdict: READY-WITH-GAPS.** The mint/consume core is live, keyed and real:
`processValueAddedBatch`, `processHarvestLot`, `applyDigestate` and
`consumeInventoryQuantity` all mutate real balances and settle with once keys.
The remaining gaps are at the **sale gate / provenance** seam: one settlement
outlet (`settle_specialty_contract`) never checks the graded-lot gate, and the
source-herd identity is dropped on both the value-added and graded paths, so
withdrawal checks widen to unrelated herds (or go inert). One published helper
(`creditStandalonePowerSurplus`) has no live caller.

**Runtime probing:** skipped by operator instruction. No tests or dispatcher
probes were run; every finding below is a source-verified file/symbol pair with
a live-caller chain. A committed end-to-end `--seed 1` probe is absent (L5).

## Stage documents

| # | Stage | Document | Headline |
|---|------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Lots, outputs, lineage and enabling tools are observable. |
| 2 | Value-added processing | [02-value-added-processing.md](02-value-added-processing.md) | Source consumed once; one keyed output. Provenance dropped. |
| 3 | Specialty post-harvest | [03-specialty-post-harvest.md](03-specialty-post-harvest.md) | One `*-GRADED` lot; no duplicate; no herd stamp. |
| 4 | Diversified sinks | [04-diversified-sinks.md](04-diversified-sinks.md) | Digestate and energy are once-keyed; one dead helper. |
| 5 | Inventory consumption | [05-inventory-consumption.md](05-inventory-consumption.md) | Real balance, over-draw throws; no shortfall contract. |
| 6 | No-double-mint | [06-no-double-mint.md](06-no-double-mint.md) | Regrade/reprocess refusals hold; withdrawal laundering seam. |
| 7 | Zero-quantity residue | [07-zero-quantity-residue.md](07-zero-quantity-residue.md) | Zero raw lot refused; full consumption removes the row. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Settlement once-keyed; no committed cross-enterprise probe. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
and exact file/symbol fixes, including the "Resolved since prior audit" section.

## Design sources read

`README.md`; all non-test `lat.md/*.md` docs, chiefly
`lat.md/crop-operations.md#Value-added processing`,
`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`,
`lat.md/crop-operations.md#Hauling and storage`,
`lat.md/enterprise-economics.md#Diversified enterprises`,
`lat.md/enterprise-economics.md#Final energy settlement guards`,
`lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`,
`lat.md/state-seams.md`, `lat.md/marketing-channels.md`,
`lat.md/community-welfare.md`, `lat.md/design-decisions.md`,
`lat.md/api-barrels.md`. (`lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and
`deferred/` were not used.)

## Evidence labels

- **source-verified** — read in this checkout, with file/symbol and live-caller chain.
- **committed-artifact** — committed doc/artifact (e.g. reference baseline).
- **runtime-probed** — none; the operator forbade tests and dispatcher probes.
- **historical** — prior report in this folder, treated only as a lead.
