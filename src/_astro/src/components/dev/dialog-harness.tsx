import { useEffect, useMemo, useState } from 'react';
import type { PreviewResult, TurnResultView } from '@/api/types.ts';
import { ActionDialog } from '@/components/game/action-dialog';
import { buildGameActions, defaultChoice } from '@/game/action-catalog';
import { actionHint } from '@/game/hints';
import type { GameActionView, GameChoice } from '@/game/types';
import { harnessContext } from '@/dev/dialog-context';

// @lat: [[operator-dashboard#Web client#Components#Dialog Harness]]
type Preset = 'default' | 'filled' | 'invalid';

function presetValues(
  action: GameActionView,
  preset: Preset,
): Record<string, unknown> {
  if (preset === 'default') return defaultChoice(action).values;
  const values: Record<string, unknown> = {};
  for (const input of action.inputs) {
    if (preset === 'invalid') {
      if (input.kind === 'number') {
        values[input.key] =
          input.min === undefined ? -1 : input.min - (input.step ?? 1);
      } else if (input.kind === 'select') {
        values[input.key] = input.options?.[0]?.value;
      } else {
        values[input.key] = '';
      }
      continue;
    }
    if (input.kind === 'select') {
      const option =
        input.options?.find((entry) => entry.disabled !== true) ??
        input.options?.[0];
      if (option !== undefined) values[input.key] = option.value;
    } else if (input.kind === 'multiselect') {
      const option = input.options?.find((entry) => entry.disabled !== true);
      if (option !== undefined) values[input.key] = [option.value];
    } else if (input.kind === 'number') {
      values[input.key] = input.defaultValue ?? input.min ?? 1;
    } else if (input.kind === 'boolean') {
      values[input.key] = input.defaultValue ?? false;
    } else if (input.kind === 'list') {
      values[input.key] = ['example'];
    } else {
      values[input.key] =
        input.defaultValue ?? input.example ?? 'EXAMPLE-1';
    }
  }
  return values;
}

function previewFor(action: GameActionView): PreviewResult[] {
  return [
    {
      name: action.toolName,
      ok: true,
      code: 'OK',
      stateChanged: true,
      changedSections: ['cash', 'inventory'],
      details: {
        productId: 'seed-corn',
        quantity: 25,
        unitPriceCents: 104,
        grossCents: 2_600,
        discountCents: 100,
        costCents: 2_500,
        netCents: 2_500,
      },
    },
  ];
}

const RESULT: TurnResultView = {
  turnId: 'harness-result',
  ok: true,
  code: 'OK',
  roundsUsed: 1,
  roundsLeft: 3,
  results: [
    {
      name: 'harness_action',
      ok: true,
      code: 'OK',
      message: 'The harness action settled.',
      details: { costCents: 2_500, quantity: 25 },
    },
  ],
};

export function DialogHarness() {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('action') ?? 'order-input';
  const preset = (params.get('state') ?? 'filled') as Preset;
  const theme =
    params.get('theme') ??
    (window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light');
  const context = useMemo(() => harnessContext(), []);
  const actions = useMemo(() => buildGameActions(context), [context]);
  const action =
    actions.find((entry) => entry.id === requested) ??
    actions.find((entry) => entry.id === `tool:${requested}`) ??
    actions.find((entry) => entry.id === 'order-input');
  const [choice, setChoice] = useState<GameChoice>(() =>
    action === undefined
      ? { values: {} }
      : {
          ...defaultChoice(action),
          values: presetValues(action, preset),
        },
  );
  const [preview, setPreview] = useState<PreviewResult[]>([]);
  const [lastResult, setLastResult] = useState<TurnResultView | undefined>();
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.body.dataset['harness'] = action?.id ?? 'missing';
    document.body.dataset['preset'] = preset;
  }, [action?.id, preset, theme]);
  if (action === undefined) {
    return <p className="p-6 text-sm">No harness action matched.</p>;
  }
  return (
    <ActionDialog
      action={action}
      choice={choice}
      suggestions={{}}
      preview={preview}
      busy={false}
      devMode={false}
      context={context}
      roundsLeft={context.session.roundsLeft}
      onChange={(key, value) =>
        setChoice((current) => {
          const values = { ...current.values };
          if (value === undefined) delete values[key];
          else values[key] = value;
          return { ...current, values };
        })
      }
      onTarget={(targetId) =>
        setChoice((current) => ({ ...current, targetId }))
      }
      onPreview={() => setPreview(previewFor(action))}
      onConfirm={() => setLastResult(RESULT)}
      onAddToPlan={() => undefined}
      {...(lastResult === undefined ? {} : { lastResult })}
      hint={actionHint(action)}
      onCancel={() => {
        window.history.back();
      }}
    />
  );
}
