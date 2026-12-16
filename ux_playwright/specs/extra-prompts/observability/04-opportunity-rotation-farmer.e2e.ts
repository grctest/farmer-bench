import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Opportunity-rotation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Opportunity Board card on the farm desk,
 * the domain filter chips, the opportunity detail sheet, the "new this season"
 * marker, and the day-recap line for opportunities gained or expired. An empty
 * or quiet board that says which domain would need to activate to bring new
 * work.
 *
 * Analysis (Partially supported): the engine's relevance ordering does rotate
 * with newly active domains, and the Farm Desk board groups the bounded slice
 * by domain with a reconciled count and honest "not reported" values; but the
 * board is buried in a collapsed details, has no "new since" marker,
 * per-domain quiet state, sort or filter, detail sheet or full-candidate view,
 * and the AI job view shows nothing about the candidate set.
 *
 * Results (prompt_results/agent-extra-readiness/observability/opportunity-rotation-farmer):
 * PASS WITH FINDINGS - the feed is live, relevance-ranked and state-driven and
 * the documented count (eight) is accurate, but rotation is neither guaranteed
 * nor tested; findings 1 medium, 4 low (O-01..O-05).
 */
const prompt = loadPrompt('extra-prompts/observability/04-opportunity-rotation-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request, {
    seed: 'ux-opportunity-results',
  });
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** Open the Farm Desk's collapsible Opportunity board. */
async function openBoard(page: Page): Promise<void> {
  await startFarm(page);
  await expect(page.getByText('Farm desk')).toBeVisible();
  await page.locator('summary', { hasText: /^Opportunities/ }).click();
  await expect(page.getByText('Opportunity board')).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A newly active domain can produce a visible opportunity in the same seeded run.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-pivot-opportunity' });
    await expect(page.getByText('Farm desk')).toBeVisible();
    await page.locator('summary', { hasText: /^Opportunities/ }).click();
    await expect(page.getByText('Opportunity board')).toBeVisible();
    test.fail(
      true,
      'gap: the board lists the engine relevance slice but no pivot scenario activates a domain, and no "new since" marker is shown; O-01 (medium) - rotation is possible but neither guaranteed nor tested, and O-03 (low) - domains is not the rotation trigger',
    );
    await expect(page.getByText(/new since day/i)).toBeVisible();
  });

  test("The board's displayed count matches the engine's candidate count, and any mismatch is shown rather than hidden.", async ({
    page,
  }) => {
    await openBoard(page);
    const footer = page.getByText(/Showing \d+ of .* available lever\(s\)/);
    await expect(footer).toBeVisible();
    const sentence = await footer.innerText();
    const shown = Number(sentence.match(/Showing (\d+)/)?.[1]);
    const candidates = Number(sentence.match(/of (\d+) available/)?.[1]);
    if (Number.isFinite(candidates)) {
      expect(
        shown,
        'the visible cards never claim more than the engine counts',
      ).toBeLessThanOrEqual(candidates);
    }
    // A mismatch, if it ever occurs, has its own report line.
    await expect(
      page.getByText(/The board shows more cards than the engine counts/),
    ).toHaveCount(0);
    // Results layer (stage 5): the full report behind the footer is served by
    // get_profit_levers, so the count has an engine authority to reconcile to.
    await engineSession(page, async (sessionId) => {
      const report = await submitTurn(page.request, sessionId, [
        { name: 'get_profit_levers' },
      ]);
      expect(report.ok, `get_profit_levers answers: ${report.code}`).toBe(true);
      const text = JSON.stringify(report);
      expect(text, 'the full lever list is published').toContain('"levers"');
      expect(text, 'the opportunity report is published').toContain(
        'opportunityReport',
      );
    });
  });

  test('The visible list is not a fixed leading slice: sorting and filtering can surface cards from every active domain.', async ({
    page,
  }) => {
    await openBoard(page);
    test.fail(
      true,
      'gap: there is no sort or domain filter control; the board is the engine relevance slice as served; O-01 - a newly active domain\'s lever can stay below the permanently high-relevance levers for a whole season',
    );
    await expect(page.getByLabel(/sort/i)).toBeVisible();
  });

  test('Every opportunity names its enabling tool and its expiry.', async ({
    page,
  }) => {
    await openBoard(page);
    // The board is honest that expiry is not published anywhere...
    await expect(
      page.getByText(/Expiry and per-card values are not published/),
    ).toBeVisible();
    // ...but a card itself carries neither an expiry nor its own not-reported line.
    test.fail(
      true,
      'gap: expiry is not published by the observation and a card never states it per card - only the board footer does; the tool is named only when it is available (a Pursue chip)',
    );
    await expect(
      page
        .locator('li', { hasText: 'Why this card?' })
        .first()
        .getByText(/expiry/i),
    ).toBeVisible();
  });

  test('Taking an opportunity refreshes the board so the card no longer appears open.', async ({
    page,
  }) => {
    await openBoard(page);
    test.fail(
      true,
      'gap: pursuing a card opens a tool and the card has no taken state; the board is refreshed only by the next context, with no stamp or receipt',
    );
    await expect(page.getByText(/^taken\b/i).first()).toBeVisible();
  });

  test('Pursuing a card ends in an in-dialog receipt with the outcome and the refreshed count; the detail sheet shows the full deal before commitment.', async ({
    page,
  }) => {
    await openBoard(page);
    test.fail(
      true,
      'gap: there is no opportunity detail sheet and no in-dialog receipt with an outcome and refreshed count',
    );
    await expect(page.getByText(/value realised/i)).toBeVisible();
  });

  test('Every value is unit-labelled and estimate-marked where projected; domain and sort are selects and the sort order is stated in words.', async ({
    page,
  }) => {
    await openBoard(page);
    // The ordering is at least stated in words today.
    await expect(
      page.getByText("Ranked by the engine's own relevance order"),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the board states that value, effort, distance and expiry are not published, so no unit labels or estimate marks exist; there is no domain select and no sort select',
    );
    await expect(
      page
        .locator('li', { hasText: 'Why this card?' })
        .first()
        .getByText(/estimate/i),
    ).toBeVisible();
  });

  test('At 360 px cards are one column with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the detail sheet open.', async ({
    page,
  }) => {
    await openBoard(page);
    await noOverflow360(page);
    await axeClean(page);
    test.fail(
      true,
      'gap: there is no opportunity detail sheet to open, and 44 px targets are not enforced on the cards',
    );
    await expect(page.getByRole('dialog', { name: /opportunity/i })).toBeVisible();
  });

  test('A test names the rotation: a domain that activates mid-run produces a visible card, and a count mismatch is displayed rather than resolved by picking a number.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-rotation' });
    await expect(page.getByText('Farm desk')).toBeVisible();
    await page.locator('summary', { hasText: /^Opportunities/ }).click();
    await expect(page.getByText('Opportunity board')).toBeVisible();
    test.fail(
      true,
      'gap: no mid-run domain activation is driven, and no count-mismatch state is displayed or asserted; O-01 - no test asserts rotation, O-04 (low) - zero-relevance levers fill unused slots and O-05 (low) - levers with unvalidated tools are dropped silently',
    );
    await expect(page.getByText(/candidate count/i)).toBeVisible();
  });
});
