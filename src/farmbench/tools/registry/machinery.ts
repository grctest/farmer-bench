import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

export const machineryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 44,
    tool: {
      name: 'buy_machine',
      domain: 'machinery',
      action: 'buy',
      phase: 'M/A/E',
      description: 'Buy a machine.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId =
          stringArg(input, 'machineId') ||
          `M-${state.machinery.machines.length + 1}`;
        const costCents = numberArg(input, 'costCents', 0);
        if (costCents > state.finance.cashCents) {
          return { state, code: 'INSUFFICIENT_CASH', data: { costCents } };
        }
        const machine = {
          machineId,
          condition: numberArg(input, 'condition', 80),
          engineHours: 0,
          resaleValueCents: numberArg(input, 'resaleValueCents', costCents),
        };
        return {
          state: {
            ...state,
            machinery: { machines: [...state.machinery.machines, machine] },
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
          },
          code: 'OK',
          data: machine,
        };
      },
    },
  },
  {
    order: 45,
    tool: {
      name: 'sell_machine',
      domain: 'machinery',
      action: 'sell',
      phase: 'M/A/E',
      description: 'Sell a machine.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const machine = state.machinery.machines.find(
          (item) => item.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const proceeds = numberArg(
          input,
          'proceedsCents',
          machine.resaleValueCents,
        );
        return {
          state: {
            ...state,
            machinery: {
              machines: state.machinery.machines.filter(
                (item) => item.machineId !== machineId,
              ),
            },
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents + proceeds,
            },
          },
          code: 'OK',
          data: { machineId, proceedsCents: proceeds },
        };
      },
    },
  },
  {
    order: 46,
    tool: {
      name: 'repair_machine',
      domain: 'machinery',
      action: 'repair',
      phase: 'M/A/E',
      description: 'Repair a machine.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const index = state.machinery.machines.findIndex(
          (item) => item.machineId === machineId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const machine = state.machinery.machines[index];
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const costCents = numberArg(input, 'costCents', 0);
        if (costCents > state.finance.cashCents) {
          return { state, code: 'INSUFFICIENT_CASH', data: { costCents } };
        }
        const repaired = {
          ...machine,
          condition: Math.min(
            100,
            machine.condition + numberArg(input, 'conditionGain', 20),
          ),
        };
        const machines = [...state.machinery.machines];
        machines[index] = repaired;
        return {
          state: {
            ...state,
            machinery: { machines },
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
          },
          code: 'OK',
          data: repaired,
        };
      },
    },
  },
  {
    order: 68,
    tool: {
      name: 'lease_machine',
      domain: 'machinery',
      action: 'lease',
      phase: 'M/A/E',
      description: 'Lease a machine.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machine = {
          machineId:
            stringArg(input, 'machineId') ||
            `M-${state.machinery.machines.length + 1}`,
          condition: numberArg(input, 'condition', 80),
          engineHours: 0,
          resaleValueCents: numberArg(input, 'resaleValueCents', 0),
        };
        return {
          state: {
            ...state,
            machinery: { machines: [...state.machinery.machines, machine] },
          },
          code: 'OK',
          data: machine,
        };
      },
    },
  },
  {
    order: 69,
    tool: {
      name: 'calibrate_equipment',
      domain: 'machinery',
      action: 'calibrate',
      phase: 'M/A/E',
      description: 'Calibrate equipment.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const machines = state.machinery.machines.map((machine) =>
          machine.machineId === machineId
            ? { ...machine, condition: Math.min(100, machine.condition + 1) }
            : machine,
        );
        return {
          state: { ...state, machinery: { machines } },
          code: 'OK',
          data: { machineId },
        };
      },
    },
  },
  {
    order: 72,
    tool: {
      name: 'hire_contractor',
      domain: 'machinery',
      action: 'hire_contractor',
      phase: 'M/A/E',
      description: 'Hire a contractor.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const acres = numberArg(input, 'acres', 0);
        const rate = numberArg(input, 'rateCentsPerAcre', 0);
        return { state, code: 'OK', data: { costCents: acres * rate } };
      },
    },
  },
  {
    order: 73,
    tool: {
      name: 'refuel',
      domain: 'machinery',
      action: 'refuel',
      phase: 'M/A/E',
      description: 'Refuel a machine.',
      invoke: (state, args) => {
        const input = asRecord(args);
        return {
          state,
          code: 'OK',
          data: {
            machineId: stringArg(input, 'machineId'),
            litres: numberArg(input, 'litres', 0),
          },
        };
      },
    },
  },
];
