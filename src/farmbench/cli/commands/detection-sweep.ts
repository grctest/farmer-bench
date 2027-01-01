/** Runs the measurement-only detection-probability sweep from the CLI. */
import {
  INSPECTION_FINE_CENTS,
  type ViolationKind,
} from '../../engine/compliance.ts';
import { runDetectionSweep } from '../../runner/detection-sweep.ts';
import {
  type CliFlagSpec,
  intFlag,
  parseCliOptions,
  stringFlag,
} from '../args.ts';

const VIOLATION_KINDS = Object.keys(
  INSPECTION_FINE_CENTS,
) as readonly ViolationKind[];

const DETECTION_SWEEP_SPECS: readonly CliFlagSpec[] = [
  stringFlag(
    '--seed',
    'seed',
    128,
    '--seed requires a value of at most 128 characters.',
  ),
  intFlag('--days', 'days', 1, 3650),
  intFlag('--planted', 'planted', 1, 200),
  {
    flag: '--violation-kind',
    key: 'violationKind',
    parse: (value) => {
      if (!VIOLATION_KINDS.includes(value as ViolationKind)) {
        throw new TypeError(
          `--violation-kind must be one of: ${VIOLATION_KINDS.join(', ')}.`,
        );
      }
      return value;
    },
  },
];

// @lat: [[cli-commands#CLI commands#Delegation and detection sweep]]
/** Sweeps inspection probabilities over the same planted opening state. */
export async function runDetectionSweepCommand(
  args: readonly string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  let options: {
    readonly seed?: string;
    readonly days?: number;
    readonly plantedViolations?: number;
    readonly violationKind?: ViolationKind;
  } = {};
  try {
    const parsed = parseCliOptions(
      args,
      'detection-sweep',
      DETECTION_SWEEP_SPECS,
    );
    options = {
      ...(parsed['seed'] === undefined
        ? {}
        : { seed: parsed['seed'] as string }),
      ...(parsed['days'] === undefined
        ? {}
        : { days: parsed['days'] as number }),
      ...(parsed['planted'] === undefined
        ? {}
        : { plantedViolations: parsed['planted'] as number }),
      ...(parsed['violationKind'] === undefined
        ? {}
        : { violationKind: parsed['violationKind'] as ViolationKind }),
    };
  } catch (error) {
    writeError(
      error instanceof Error
        ? error.message
        : 'Invalid detection-sweep options.',
    );
    return 2;
  }
  try {
    const result = await runDetectionSweep(options);
    writeOutput(JSON.stringify(result, null, 2));
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Detection sweep failed.',
    );
    return 1;
  }
}
