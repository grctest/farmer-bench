# Oilseed sunflower buyer vs ornamental bunch channel — agent-readiness audit

Lens: **`sunflower` is an oilseed sold in pounds to oil manufacturers, while ornamental
`sunflower_flowers` bunches are a separate florist channel; the two units and outlets
must not leak into each other**. Persona: an AI agent running one fixed-seed 365-day
season, harvesting sunflower seed, selling pounds into the oil buyer, then trying to route
the same lot through a florist bunch channel and expecting a unit mismatch.

**Verdict: READY-WITH-GAPS.** The pound basis is consistently wired from catalog through
harvest, dockage conversion, channels and settlement, and the bunch and pound products are
kept apart by distinct crop ids and channel scopes. The gaps are observability (the sales
slice is pruned away), dead evidence (the committed lens prices corn, not sunflower), and
the elevator channels advertising a crop they cannot physically haul.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | lb is the quote unit; the sales slice is pruned. |
| 2 | Oilseed lot units | [02-oilseed-lot-units.md](02-oilseed-lot-units.md) | 30 lb/bu midpoint converts lb↔bu with live callers. |
| 3 | Oil-manufacturer buyer | [03-oil-manufacturer-buyer.md](03-oil-manufacturer-buyer.md) | `oil_crush` is a real lb-denominated direct channel. |
| 4 | Unit leakage guard | [04-unit-leakage-guard.md](04-unit-leakage-guard.md) | Bunch channels are crop-scoped to `sunflower_flowers`. |
| 5 | Grade truth | [05-grade-truth.md](05-grade-truth.md) | Grain grade gates the oil quote; no florist grade reaches it. |
| 6 | Caller-price rejection | [06-caller-price-rejection.md](06-caller-price-rejection.md) | Price aliases are ignored and echoed. |
| 7 | Catalog and tool wiring | [07-catalog-and-tool-wiring.md](07-catalog-and-tool-wiring.md) | Both products load; the elevator channel list over-promises. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Committed lens is a corn proxy; no sunflower settlement evidence. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed scenario or
baseline entry; **runtime-probed** = a fixed-seed dispatcher probe run for this audit
(none: the operator's compute constraint ruled out a 365-day replay, and no short probe was
indispensable). Each stage document lists the symbols inspected; findings cite file/symbol
with the caller chain or a committed artifact.
