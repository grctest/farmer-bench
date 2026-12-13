# Stage 5 - Calibration

Does `FSA_CALIBRATED_REFERENCE_CENTS` provide a calibrated baseline that the
coupling builds on?

**Verdict: Not wired (Low authority-gap finding).**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| FSA reference table | corn 442, soybean 1071, winter_wheat 635, oats 240 cents/bu | `src/farmbench/engine/calibrated-finance.ts:281-286` |
| FSA program use | PLC/ARC reference lookup | `src/farmbench/engine/fsa.ts:103-104` |
| Programs use | re-exported as `ARC_PLC_REFERENCE_CENTS` | `src/farmbench/engine/programs.ts:283` |
| Tool use | re-exported in the programs registry | `src/farmbench/tools/registry/programs.ts:191` |
| Coupling use | none - the coupling path reads only `priceProfiles['corn'].basePriceCents` | `src/farmbench/engine/input-market.ts:762-769` |

## Trace

The calibrated table is live for FSA/ARC/PLC payment math, but no coupling
caller imports it. The coupling baseline is the market profile base
(500 cents for corn), while the FSA reference is a program-payment price
(442 cents). They are different authorities, so feeding the FSA value into
the market move would make the coupled term non-zero at equilibrium
(500 vs 442 would read as a +13% "rally"). That makes this a documentation
gap, not a pricing break: `lat.md/enterprise-economics.md` describes FSA
pricing without claiming the coupling uses it.

## What works

- The calibrated reference is consumed where it belongs (program payments).

## What is broken

- Nothing functionally; the audit lens asked whether the coupling builds on
  it and the answer is no. Two price anchors for the same crop exist with no
  published explanation of which one governs which decision.

## Fix

Either document explicitly that input coupling is anchored to the market
profile base (and why), or expose both anchors in the readout
(`marketBaseCents`, `fsaReferenceCents`) so the agent can see the difference.
Do not feed the FSA table into `commodityReferenceMovePct`.

## Evidence class

source-verified.
