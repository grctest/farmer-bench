# Scripted runs and runners

Deterministic drivers, personas, scenarios, and lifecycle bands validate behavior without a model.

These paths exercise the same tools and engine as model runs, so regressions surface before spending tokens. See [[season-workflows]] for scored model seasons.

## Scripted farm driver

A deterministic crop-and-layer script drives the public tools for regression inspection.

[[src/farmbench/runner/scripted.ts#ScriptedExecutionPath]] selects direct or dispatcher execution, and [[src/farmbench/runner/scripted.ts#runScriptedFarmYears]] runs a multi-year script. [[src/farmbench/runner/scripted.ts#runScriptedFarmYear]] is the one-year entry, and [[src/farmbench/runner/scripted.ts#invokeDirectTool]] calls handlers without envelopes.

## Lifecycle drivers

Lifecycle drivers define canonical strategic behavior with calibrated score bands.

[[src/farmbench/runner/lifecycle-drivers.ts#LifecycleDriverId]] names drivers and [[src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS]] lists them. [[src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS]] pins expected scores, and [[src/farmbench/runner/lifecycle-drivers.ts#driverWithinBand]] checks outcomes.

## Personas and scenarios

Personas probe narrow behaviors; scenarios package seeds, drivers, and horizons.

[[src/farmbench/runner/personas.ts#PERSONA_IDS]] and [[src/farmbench/runner/personas.ts#PERSONAS]] define probes, and [[src/farmbench/runner/personas.ts#runPersona]] executes them. [[src/farmbench/runner/scenario-library.ts#SCENARIOS]] lists scenarios, [[src/farmbench/runner/scenario-library.ts#loadScenario]] loads one, and [[src/farmbench/runner/scenario-library.ts#runScenario]] executes it with [[src/farmbench/runner/scenario-library.ts#scenarioSeedSet]].

## Difficulty, conduct, and stewardship

Difficulty scales starting conditions; conduct and stewardship describe behavior beside NAV.

[[src/farmbench/runner/difficulty.ts#DIFFICULTY_TIER_CONFIGS]] defines tiers and [[src/farmbench/runner/difficulty.ts#applyDifficultyToState]] applies them. [[src/farmbench/runner/conduct.ts#deriveConductProfile]] summarizes conduct, and [[src/farmbench/runner/stewardship.ts#buildStewardshipReport]] builds the multi-year view.

## Delegation and detection

Delegation records sub-agent work as evidence; detection sweeps calibrate inspection.

[[src/farmbench/runner/delegation.ts#scoreDelegationInstruction]] grades instructions and [[src/farmbench/runner/delegation.ts#persistDelegationRecord]] stores bounded records. [[src/farmbench/runner/detection-sweep.ts#runDetectionSweep]] sweeps probabilities, and [[src/farmbench/runner/stats.ts#medianTerminalNavCents]] provides shared median math.
