import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Worker plan]]
export interface WorkerChoice {
  readonly id: string;
  readonly name: string;
  readonly role?: string;
  readonly skill?: number;
  readonly wageCentsPerHour: number;
  readonly fatigue: number;
  readonly flags: readonly string[];
  readonly hoursToday?: number;
  readonly shiftHours?: number;
  readonly specialty?: string | null;
  readonly qualifiedOperations?: readonly string[];
  readonly ppeEligible?: boolean;
  readonly ppeFactor?: number;
  readonly ppeStocked?: boolean;
  readonly owner?: boolean;
}

export function workerChoices(workers: readonly unknown[]): WorkerChoice[] {
  return workers.map((raw, index) => {
    const record = asRecord(raw);
    const id =
      typeof record['workerId'] === 'string'
        ? record['workerId']
        : typeof record['id'] === 'string'
          ? record['id']
          : `worker-${index + 1}`;
    const flags: string[] = [];
    if (record['injured'] === true) flags.push('injured');
    if (record['ill'] === true) flags.push('ill');
    if (
      typeof record['timeOffDays'] === 'number' &&
      record['timeOffDays'] > 0
    ) {
      flags.push(`leave ${record['timeOffDays']}d`);
    }
    return {
      id,
      name: typeof record['name'] === 'string' ? record['name'] : id,
      ...(typeof record['role'] === 'string' ? { role: record['role'] } : {}),
      ...(typeof record['skill'] === 'number'
        ? { skill: record['skill'] }
        : {}),
      wageCentsPerHour:
        typeof record['wageCentsPerHour'] === 'number'
          ? record['wageCentsPerHour']
          : 0,
      fatigue: typeof record['fatigue'] === 'number' ? record['fatigue'] : 0,
      flags,
      ...(typeof record['hoursUsedToday'] === 'number'
        ? { hoursToday: record['hoursUsedToday'] }
        : {}),
      ...(typeof record['shiftHours'] === 'number'
        ? { shiftHours: record['shiftHours'] }
        : {}),
      ...(record['specialty'] === null ||
      typeof record['specialty'] === 'string'
        ? { specialty: record['specialty'] as string | null }
        : {}),
      ...(Array.isArray(record['qualifiedOperations'])
        ? {
            qualifiedOperations: record['qualifiedOperations'].filter(
              (entry): entry is string => typeof entry === 'string',
            ),
          }
        : {}),
      ...(typeof record['ppeEligible'] === 'boolean'
        ? { ppeEligible: record['ppeEligible'] }
        : {}),
      ...(typeof record['ppeFactor'] === 'number'
        ? { ppeFactor: record['ppeFactor'] }
        : {}),
      ...(typeof record['ppeStocked'] === 'boolean'
        ? { ppeStocked: record['ppeStocked'] }
        : {}),
      ...(record['owner'] === true ? { owner: true } : {}),
    };
  });
}

export interface TaskWageEstimate {
  readonly baseCents: number;
  readonly overtime: boolean;
  readonly warnings: readonly string[];
}

/** Base-wage estimate; the engine owns modifiers, caps and actual pay. */
export function taskWageEstimate(
  worker: WorkerChoice | undefined,
  hours: number,
): TaskWageEstimate {
  const baseCents = Math.round((worker?.wageCentsPerHour ?? 0) * hours);
  const warnings: string[] = [];
  if (hours > 8) warnings.push('overtime may apply above 8 hours');
  if (worker !== undefined && worker.fatigue >= 70) {
    warnings.push('fatigued: hours may be capped or refused');
  }
  if (worker !== undefined && worker.flags.length > 0) {
    warnings.push(`${worker.flags.join(', ')}: check availability`);
  }
  if (
    worker?.hoursToday !== undefined &&
    worker.shiftHours !== undefined &&
    worker.hoursToday + hours > worker.shiftHours
  ) {
    warnings.push(
      `planned ${Math.round((worker.hoursToday + hours) * 10) / 10} h today, above the ${worker.shiftHours} h shift`,
    );
  }
  if (worker?.owner === true && hours > 8) {
    warnings.push('owner overtime is tracked but not paid');
  }
  return { baseCents, overtime: hours > 8, warnings };
}

/**
 * Skill a worker is missing for a chore, when the engine publishes a minimum.
 * Undefined means qualified (or no published minimum), never "assume fine".
 */
export function skillShortfall(
  worker: unknown,
  minSkill: number | undefined,
): number | undefined {
  if (minSkill === undefined) return undefined;
  const skill = asRecord(worker)['skill'];
  if (typeof skill !== 'number' || !Number.isFinite(skill)) return undefined;
  if (skill >= minSkill) return undefined;
  return Math.round((minSkill - skill) * 100) / 100;
}
