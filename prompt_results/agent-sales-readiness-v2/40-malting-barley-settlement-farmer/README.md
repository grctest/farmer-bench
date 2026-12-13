# 40 - Malting-barley settlement farmer audit (agent-sales-readiness-v2)

Audit of the malting-barley sales tech tree for agentic readiness over a
365-day season. Source-only audit: runtime behavior is **not re-probed** (see
`verification.md`).

Lens: protein, moisture and germination specs decide contract versus feed
price.

## Stage documents

| Stage | Document | Headline result |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Protein/moisture surface in observation; germination and malting claim state do not. |
| 2 Quality | `02-quality.md` | `maltingBarleyQuality` is state-derived at harvest, but germination comes from the planted seed lot, not the harvested grain. |
| 3 Premium constants | `03-premium-constants.md` | Both constants are consumed by payments in two separate malting paths. |
| 4 Settlement | `04-settlement.md` | `maltingBarleySettlementCents` posts real cash, but the receipt reports the commodity figure, not the posted malting figure. |
| 5 Claim status | `05-claim-status.md` | The claim reason is readable but the enabling tool is wrong, and the gate reads a stale germination source. |
| 6 Rotation memory | `06-rotation-memory.md` | N inputs persist on the field and rotation quality feeds stand quality; the resulting history is not surfaced. |
| 7 Probe | `07-probe.md` | Source-traced in-spec vs out-of-spec expectations; not executed. |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | Cash and inventory mutate on both outlets; no runtime year replayed. |

## Findings and fixes

`findings-and-fixes.md` ranks every finding by severity with the exact
file/symbol fix. `verification.md` records method, constraints and caller
chains.
