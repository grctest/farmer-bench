import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { GLOSSARY } from '@/game/glossary';
import type { GameSuggestion } from '@/game/suggestions';

// @lat: [[operator-dashboard#Web client#Components#Suggestions panel]]
/** Hints shown before the rest fold away; the dock carries the top one. */
const SHOWN = 4;

export function SuggestionsPanel({
  suggestions,
  onOpen,
  day = 0,
}: {
  suggestions: readonly GameSuggestion[];
  onOpen: (actionId: string) => void;
  day?: number;
}) {
  const tip =
    GLOSSARY[
      (((day * 13) % GLOSSARY.length) + GLOSSARY.length) % GLOSSARY.length
    ];
  const row = (suggestion: GameSuggestion) => (
    <li key={suggestion.id} className="rounded border p-2 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{suggestion.label}</span>
        {suggestion.actionId === undefined ? null : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (suggestion.actionId !== undefined) {
                onOpen(suggestion.actionId);
              }
            }}
          >
            Open
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{suggestion.reason}</p>
    </li>
  );
  const shown = suggestions.slice(0, SHOWN);
  const rest = suggestions.slice(SHOWN);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Today at the farm</CardTitle>
        <CardDescription>Static hints from the current state.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">{shown.map(row)}</ul>
        {rest.length === 0 ? null : (
          <details className="mt-2 rounded border border-dashed px-2 py-1">
            <summary className="cursor-pointer text-xs text-muted-foreground">
              {rest.length} more hint{rest.length === 1 ? '' : 's'}
            </summary>
            <ul className="mt-1 space-y-2">{rest.map(row)}</ul>
          </details>
        )}
        {tip === undefined ? null : (
          <details className="mt-2 rounded border border-dashed p-2 text-xs">
            <summary className="cursor-pointer text-muted-foreground">
              Tip: {tip.term}
            </summary>
            <p className="mt-1">{tip.definition}</p>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
