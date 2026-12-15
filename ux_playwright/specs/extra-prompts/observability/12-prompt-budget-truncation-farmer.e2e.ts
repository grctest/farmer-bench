import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Prompt-budget-truncation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Delegate-the-Day review sheet, the "What
 * the advisor saw" summary, the trim disclosure list, the pinned deadline card,
 * the available-tools line, and the plan-approval footer. A day-recap note when
 * the prompt was trimmed, with a link to the transcript.
 *
 * Analysis (Partially supported): an "Advisor view" already discloses the
 * discovered budget, its source, a degraded fallback, the largest prompt and
 * per-turn trim steps with dropped alert, deadline and enabling-tool ids; but it
 * lives in Office › History, has no per-section kept counts, no pin check
 * against the final prompt, no tools line, no approve/edit/reject plan, no
 * receipt and no day-recap note.
 */
const prompt = loadPrompt('extra-prompts/observability/12-prompt-budget-truncation-farmer.md');

/** Open the Farm office history desk on its Advisor view tab. */
async function openAdvisorView(page: Page) {
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Advisor view' }).click();
  await expect(
    office.getByRole('tab', { name: 'Advisor view' }),
  ).toHaveAttribute('aria-selected', 'true');
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The advisor view names the budget source and flags a degraded fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(
      office.getByText(/No provider turns recorded yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Advisor view exists, but a manual farm records no provider turns, so no budget source badge or degraded-fallback flag is ever shown; the Delegate-the-Day review sheet does not exist in Guided Farm',
    );
    await expect(office.getByText(/^budget: /)).toBeVisible();
    await expect(office.getByText(/Fallback window/)).toBeVisible();
  });

  test('The trim list reports exactly the sections that were cut, with kept and total counts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(
      office.getByText(/No provider turns recorded yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no trim list with kept-of-total counts exists anywhere; the Advisor view can only list already-recorded trimmed section names per provider turn ("Trimmed in order: a → b")',
    );
    await expect(office.getByText(/kept \d+ of \d+/)).toBeVisible();
  });

  test('On a busy late-season day, the one approaching deadline still appears in the final prompt text.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no pin check against the final prompt text and no way to seed a busy late-season day from Guided Farm',
    );
    await expect(office.getByText(/Pinned deadline/i)).toBeVisible();
  });

  test('The tool named by that deadline still appears in the final available-tools line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the advisor view has no available-tools line, so the enabling tool of a deadline cannot be checked against it',
    );
    await expect(office.getByText(/Available tools:/)).toBeVisible();
  });

  test('Approval is blocked with a plain reason when the deadline or its tool is missing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Delegate-the-Day approval in Guided Farm, so no blocked-approval state with a plain reason can appear',
    );
    await expect(
      office.getByRole('button', { name: /smaller day/i }),
    ).toBeVisible();
  });

  test("The run's transcript artifact is inspectable from the day recap.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Transcript' }).click();
    await expect(office.getByPlaceholder('Filter by tool name')).toBeVisible();
    await office.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await sleep.getByRole('button', { name: 'Next morning' }).click();
    const recap = page.getByRole('dialog', { name: /Day \d+ recap/ });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: the transcript is reachable from the Farm office History desk, but the day recap carries no trim note and no link back to it',
    );
    await expect(
      recap
        .getByRole('link', { name: /transcript/i })
        .or(recap.getByRole('button', { name: /transcript/i })),
    ).toBeVisible();
  });

  test('The footer summarizes final size, trimmed sections and the deadline check directly above the approve button.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no approval footer, so no summary of final size, trimmed sections or the deadline check sits above an approve button',
    );
    await expect(office.getByText(/sections trimmed/)).toBeVisible();
  });

  test("Approving produces a receipt that matches the day recap's trim note, including the pinned deadline and its tool.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no approve action and no trim note in the day recap, so no receipt can match one',
    );
    await expect(office.getByText(/trim note/i)).toBeVisible();
  });

  test('A blocked approval keeps the plan visible and offers a retry-with-smaller-day action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no plan can be delegated or blocked in Guided Farm, and there is no retry-with-smaller-day action',
    );
    await expect(
      office.getByRole('button', { name: /retry with a smaller day/i }),
    ).toBeVisible();
  });

  test('At 360 px the sheet has no horizontal overflow, the trim list scrolls within itself, and the footer buttons keep 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no Delegate-the-Day sheet or trim list, and the office buttons are 24-32 px tall, below the 44 px target',
    );
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });

  test("Axe reports no serious or critical violations with the sheet open; the pin check's name matches the visible deadline card.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openAdvisorView(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no pin check and no pinned deadline card, so their names cannot match',
    );
    await expect(office.getByText(/Deadline present:/)).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
