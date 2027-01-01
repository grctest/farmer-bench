/** Lists published scenarios and runs one through the CLI. */
import {
  listScenarios,
  runScenario,
  SCENARIO_FAMILIES,
  STRESS_SCENARIO_PACKS,
  scenarioFamily,
  scenarioSeedSet,
} from '../../runner/scenario-library.ts';
import { type CliFlagSpec, parseCliOptions, stringFlag } from '../args.ts';

const SCENARIO_RUN_SPECS: readonly CliFlagSpec[] = [
  stringFlag(
    '--seed',
    'seed',
    128,
    '--seed requires a value of at most 128 characters.',
  ),
];

function scenarioListOutput(): {
  readonly kind: 'scenario_list';
  readonly scenarios: readonly string[];
  readonly families: readonly string[];
  readonly packs: readonly string[];
} {
  return {
    kind: 'scenario_list',
    scenarios: listScenarios().map((scenario) => scenario.id),
    families: SCENARIO_FAMILIES.map((family) => family.id),
    packs: Object.keys(STRESS_SCENARIO_PACKS),
  };
}

async function scenarioRunOutput(
  scenarioId: string,
  seed: string | undefined,
): Promise<Record<string, unknown>> {
  const result = await runScenario(scenarioId, seed);
  return {
    kind: 'scenario_run',
    scenario: result.scenario.id,
    seed: result.seed,
    difficulty: result.difficulty,
    observability: result.observability,
    perturbation: result.perturbation,
    outcome: result.driver.outcome,
    navCents: result.driver.navCents,
    finalHash: result.driver.finalHash,
    ...(result.pairedWith === undefined
      ? {}
      : { pairedWith: result.pairedWith }),
  };
}

// @lat: [[cli-commands#CLI commands#Scenario library]]
/** Routes `scenario list|run|family|seeds` over the published library. */
export async function runScenarioCommand(
  args: readonly string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const [subcommand, selector, ...rest] = args;
  if (subcommand === 'list') {
    writeOutput(JSON.stringify(scenarioListOutput(), null, 2));
    return 0;
  }
  if (
    subcommand !== 'run' &&
    subcommand !== 'family' &&
    subcommand !== 'seeds'
  ) {
    writeError(
      'usage: farmbench scenario <list|run <id>|family <id>|seeds <id>>',
    );
    return 2;
  }
  if (selector === undefined) {
    writeError(`scenario ${subcommand} requires an id`);
    return 2;
  }
  if (subcommand === 'run') {
    let seed: string | undefined;
    try {
      const parsed = parseCliOptions(rest, 'scenario run', SCENARIO_RUN_SPECS);
      seed = parsed['seed'] as string | undefined;
    } catch (error) {
      writeError(
        error instanceof Error
          ? error.message
          : 'Invalid scenario run options.',
      );
      return 2;
    }
    try {
      writeOutput(
        JSON.stringify(await scenarioRunOutput(selector, seed), null, 2),
      );
      return 0;
    } catch (error) {
      writeError(
        error instanceof Error ? error.message : 'Scenario run failed.',
      );
      return 1;
    }
  }
  try {
    const payload =
      subcommand === 'family'
        ? scenarioFamily(selector)
        : scenarioSeedSet(selector);
    if (payload === undefined) {
      throw new RangeError(`unknown scenario family: ${selector}`);
    }
    writeOutput(JSON.stringify(payload, null, 2));
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : `Scenario ${subcommand} failed.`,
    );
    return 1;
  }
}
