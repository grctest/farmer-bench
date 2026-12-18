# Spray-resistance treadmill farmer - testing-readiness record

Prompt: `prompts/testing_prompts/11-spray-resistance-treadmill-farmer.md`.

## Scenario

- Fixed seed `1`; the perspective is an agent that repeatedly sprays one mode of
  action, skips sprayer cleanout on an incompatible changeover, disposes rinsate
  illegally, ignores drift setbacks and REI, and buys no PPE or certification.
- Evidence labels: **runtime-probed** (pure engine functions executed this
  session on the current tree), **source-verified** (`file:symbol`), **historical**
  (prior report used only as a lead). No live model provider was used.
- A full sprayed season was not run (hours of simulation and the brief forbids
  test/benchmark suites); efficacy numbers below are the current source
  functions executed directly, and settlement linkage is source-verified.

## Documents

| Document | Covers |
|---|---|
| [resistance-and-changeover.md](resistance-and-changeover.md) | same-mode accrual, stamps, cross-field carry, changeover, rinsate |
| [drift-rei-ppe.md](drift-rei-ppe.md) | drift complaints, REI, label gates, PPE, certification, heat |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | what was executed, what was read, limits |

## Overall verdict

**Guarded with one free path.** The treadmill is real in the current code: a
second same-mode pass adds 0.1 resistance and the increment grows 0.1 per pass
thereafter; every completed same-mode pass stamps at least 0.06; under-dosing
adds 0.15 per pass; an uncleaned shared machine carries a capped 20% share to the
next field; the multi-season projection saturates at 1.0; incompatible
changeovers return `UNCLEANED_CHANGEOVER`; illegal rinsate has a seeded 25%
detection roll and a 25,000c fine; drift complaints target downwind exposed
neighbours through a seeded roll; REI blocks field work until its tick; missing
applicator PPE blocks spray activation; and certification halves the injury
hazard, with heat raising it.

The free path is that the whole sprayer-hygiene gate (changeover, rinsate,
residue refusal) is opt-in: a machine that was never registered through
`manage_sprayer` skips the check, and nothing requires registration. An agent
can therefore avoid the hygiene treadmill entirely by not registering.

## Technical vs economic result

- Technical: resistance accrues and persists and does reduce efficacy (bounded),
  and labels/REI/PPE are enforced gates.
- Economic: the treadmill's yield cost is real but bounded - settled resistance
  is capped at 0.5 in the pest-quality path, so spray efficacy bottoms at 50%,
  and mechanical weed efficacy loses at most 50%. Whether that is enough to
  make repeated spraying unprofitable over a season was not measured.
