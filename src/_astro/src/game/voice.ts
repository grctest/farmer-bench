// @lat: [[operator-dashboard#Web client#Game logic#Farmhand voice]]
/**
 * A farmhand's one-line voice for the day boundary. Flavour only: it never
 * states a number the engine did not report and never gives advice the
 * suggestion list would contradict.
 */
export interface VoiceInput {
  readonly day: number;
  readonly phase: string;
  readonly season?: string;
  readonly cashDeltaCents?: number;
  readonly newMessages?: number;
}

const PHASE_LINES: Record<string, readonly string[]> = {
  morning: [
    'Morning. Dew on the fence posts - a good hour to walk the fields.',
    'Coffee is on. The gate is open when you are ready.',
  ],
  afternoon: [
    'Afternoon sun. Check the water before the herd does.',
    'Long light. Good time to get the spraying decision over with.',
  ],
  evening: [
    'Evening. Get the chores in before the light goes.',
    'The shadows are long - a good time to read the ledger.',
  ],
  night: [
    'Night. The books settle while we sleep.',
    'Barn is shut. Tomorrow starts from what we did today.',
  ],
};

const WEATHER_LINES: Record<string, string> = {
  spring: 'Spring mud is honest mud.',
  summer: 'Summer heat - shade and water first.',
  fall: 'Fall air. Harvest light does not wait.',
  winter: 'Winter quiet. Repairs and paperwork weather.',
};

function pick(lines: readonly string[], day: number): string {
  return lines[((day % lines.length) + lines.length) % lines.length] ?? '';
}

export function farmhandLine(input: VoiceInput): string {
  const lines = PHASE_LINES[input.phase] ?? PHASE_LINES['morning'] ?? [];
  const base = pick(lines, input.day);
  if (input.newMessages !== undefined && input.newMessages > 0) {
    return `${base} There is mail in the box.`;
  }
  if (input.cashDeltaCents !== undefined && input.cashDeltaCents !== 0) {
    return input.cashDeltaCents > 0
      ? `${base} Money came in - the till is heavier.`
      : `${base} We spent today. Worth it if the farm says so.`;
  }
  const seasonLine =
    input.season === undefined ? undefined : WEATHER_LINES[input.season];
  return seasonLine === undefined ? base : `${base} ${seasonLine}`;
}
