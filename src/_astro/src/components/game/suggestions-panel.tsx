import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { GameSuggestion } from '@/game/suggestions';

export function SuggestionsPanel({
  suggestions,
  onOpen,
}: {
  suggestions: readonly GameSuggestion[];
  onOpen: (actionId: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Today at the farm</CardTitle>
        <CardDescription>Static hints from the current state.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {suggestions.map((suggestion) => (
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
              <p className="text-xs text-muted-foreground">
                {suggestion.reason}
              </p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
