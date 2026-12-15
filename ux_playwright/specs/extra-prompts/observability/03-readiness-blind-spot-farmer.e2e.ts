import type { Locator, Page } from '@playwright/test';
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
 * Readiness-blind-spot farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the herd care card, the individual animal
 * drawer, the crew readiness card, the chore queue, the day-ahead care preview
 * in the day recap, and journal entries for due and completed chores. A care
 * alert chip on the farm desk when a chore is due today or overdue.
 *
 * Analysis (Partially supported): the engine publishes per-herd care rows with
 * due reasons, a derived due day, an enabling tool and blocked capabilities
 * with alternatives, and the Animals desk renders them as chips while crew
 * readiness reaches the Crew tab; but due days have no year or days-remaining,
 * alternatives are raw strings, and there is no chore queue, day-ahead
 * preview, snooze, neglect consequence preview or herd-care chip on the Farm
 * Desk.
 */
const prompt = loadPrompt('extra-prompts/observability/03-readiness-blind-spot-farmer.md');

/** The Animals desk with the Herd board. */
async function herdBoard(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Herd board')).toBeVisible();
  await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
  return office;
}

/** One herd's page inside the Animals desk. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await herdBoard(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await expect(office.getByText('Herd page').first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every due chore names the chore, the due day and the tool that satisfies it.', async ({
    page,
  }) => {
    const office = await herdBoard(page);
    // A care-due chip, when the herd has one, carries the day and a tool...
    await expect(
      office.getByText(/Welfare \w+|Care due:|Neglected/).first(),
    ).toBeVisible();
    // ...but with no days-remaining and a raw tool name.
    test.fail(
      true,
      'gap: the due chip reads "Care due: <reasons> · day N" and the enabling tool is a raw mono tool name; there is no days-remaining count and no player-facing tool label',
    );
    await expect(office.getByText(/· in \d+ days?/)).toBeVisible();
  });

  test('A blocked capability shows a usable alternative or explicitly says none exists.', async ({
    page,
  }) => {
    await herdBoard(page);
    test.fail(
      true,
      'gap: alternatives appear only as a comma-joined string on an existing care row; there is no alternative picker, no trade-off, and no explicit "none exists" state',
    );
    await expect(
      page.getByRole('button', { name: /alternative/i }),
    ).toBeVisible();
  });

  test('Crew readiness carries the same chore, due-day and tool detail as herd readiness.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Crew readiness is published, but only as worker cards in the People desk.
    await expect(office.getByText("Owner's day")).toBeVisible();
    test.fail(
      true,
      'gap: worker cards show blocked/alternative text and duties, but no chore due day or enabling tool; standingDuties are not merged into context.workers, and there is no Crew readiness card shaped like the herd card',
    );
    await expect(page.getByText(/Crew readiness/)).toBeVisible();
  });

  test('Completing a chore updates the readiness row and records it in the care history.', async ({
    page,
  }) => {
    const office = await herdPage(page);
    // The herd page does keep a linked-records history...
    await expect(
      office.getByText(/Linked records|No records reference this herd/).first(),
    ).toBeVisible();
    // ...but no readiness row flips from due to done with a receipt.
    test.fail(
      true,
      'gap: the herd page history lists linked records, but no readiness row updates from due to done and the action receipt never shows readiness before -> after',
    );
    await expect(office.getByText(/readiness .*done/i)).toBeVisible();
  });

  test('A neglect consequence is previewed before it happens and a recovery path is shown.', async ({
    page,
  }) => {
    await herdBoard(page);
    test.fail(
      true,
      'gap: a Neglected badge can appear, but no consequence is previewed before it happens and no recovery path or recovery chore is offered',
    );
    await expect(page.getByText(/neglect consequence/i)).toBeVisible();
  });

  test('The chore form ends in an in-dialog receipt (tool, cost, readiness before -> after) and the preview names the alternative when the primary tool is blocked.', async ({
    page,
  }) => {
    await herdPage(page);
    test.fail(
      true,
      'gap: care actions open the generic action dialog; there is no chore receipt with tool, cost and readiness before -> after, and no alternative in the preview',
    );
    await expect(
      page.getByText(/before -> after|before → after/i),
    ).toBeVisible();
  });

  test("Snooze days are bounded below the due day with a unit, and every readiness number is unit-labelled and derived from the engine's due day.", async ({
    page,
  }) => {
    await herdPage(page);
    test.fail(
      true,
      'gap: no snooze control exists in the catalog or the animal drawer, and the care card shows a bare due day without a days-remaining number or unit',
    );
    await expect(page.getByLabel(/snooze/i)).toBeVisible();
  });

  test('At 360 px the care card stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with the drawer open.', async ({
    page,
  }) => {
    await herdPage(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no separate animal drawer to open, and 44 px targets are not enforced on the care chips',
    );
    await expect(page.getByRole('dialog', { name: /animal/i })).toBeVisible();
  });

  test('A test names the closed loop: completing a chore turns the readiness row from due to done and records the tool and caretaker in the care history.', async ({
    page,
  }) => {
    await herdPage(page);
    test.fail(
      true,
      'gap: no readiness row or care receipt exists to close the loop; the linked-records history never records the tool and caretaker of a completed chore',
    );
    await expect(page.getByText(/caretaker/i)).toBeVisible();
  });
});
