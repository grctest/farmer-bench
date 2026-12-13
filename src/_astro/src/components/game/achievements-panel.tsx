import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { Achievement } from '@/game/achievements';

export function AchievementsPanel({
  achievements,
}: {
  achievements: readonly Achievement[];
}) {
  const earned = achievements.filter((entry) => entry.earned).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Milestones</CardTitle>
        <CardDescription>
          {earned} of {achievements.length} earned · this is game progress, not
          part of the score.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-1 sm:grid-cols-2">
          {achievements.map((entry) => (
            <li
              key={entry.id}
              className={`rounded border px-2 py-1 text-xs ${
                entry.earned ? 'bg-success/10' : 'opacity-70'
              }`}
            >
              <div className="flex flex-wrap items-baseline gap-1.5">
                <Badge variant={entry.earned ? 'secondary' : 'outline'}>
                  {entry.earned ? 'earned' : 'locked'}
                </Badge>
                <span className="font-medium">{entry.label}</span>
              </div>
              <p className="text-muted-foreground">{entry.hint}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
