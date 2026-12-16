import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { advancePhase, turnContext } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  previewThenConfirm,
} from '../../../support/probes.ts';

/**
 * Registry-visibility farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the action dock on the farm desk, the tool
 * drawer grouped by domain, the locked-tool card and the phase banner.
 *
 * Analysis (Partially supported): The registry publishes every tool with its
 * availability, phase and prerequisite, and Guided Farm already separates open
 * chores from a collapsed locked list with a reason on each chip; but the
 * action dock lists only two hand-mapped information tools, the tool drawer has
 * no state badges or phase filter and prints raw tool names, and there is no
 * phase banner or dead-tool report.
 *
 * Results (prompt_results/agent-extra-readiness/information/registry-visibility-farmer):
 * verdict ready-with-findings across 8 audited stages; findings 1 high (R1
 * alias tools are published but unresolvable at dispatch, breaking the V9
 * boundary evidence), 3 medium (R2 placeholder/agentSafe filters are no-ops,
 * R3 three independent tool-name alias systems, R4 text discovery capped at
 * 200 names with no coverage assertion), 1 low (R5). For registered tools the
 * advertised and admitted sets are the same.
 */
const prompt = loadPrompt('extra-prompts/information/13-registry-visibility-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every tool listed as ready runs and returns a real result.', async ({
    page,
  }) => {
    await startFarm(page);
    const ready = page.locator('button[data-game-action]:not([disabled])');
    await expect(ready.first()).toBeVisible();
    for (const chip of await ready.all()) {
      await expect(chip, 'a ready chore is never a dead button').toBeEnabled();
    }
    // The first ready chore runs end to end: review, confirm, receipt.
    await previewThenConfirm(page);
  });

  test('Every locked tool names its phase or condition.', async ({ page }) => {
    await startFarm(page);
    await page.getByText(/locked chore/).first().click();
    const locked = page.locator('button[data-game-action][disabled]');
    await expect(locked.first()).toBeVisible();
    for (const chip of await locked.all()) {
      await expect(
        chip,
        'a locked chore explains itself in a title, never a mute disabled button',
      ).toHaveAttribute('title', /.+/);
      expect((await chip.innerText()).trim().length).toBeGreaterThan(0);
    }
    test.fail(
      true,
      'gap: the lock reason is generic ("Not available in this phase" or "Requires ...") and never names the declared phase or the day it opens',
    );
    await expect(locked.first()).toHaveAttribute('title', /opens|unlocks/i);
  });

  test('A usable information tool cannot be missing from the dock and drawer.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index.getByRole('textbox', { name: 'Search tools' })).toBeVisible();
    await expect(index.getByRole('combobox', { name: 'Tool domain' })).toBeVisible();
    await expect(index.getByText(/\d+ of \d+ shown/)).toBeVisible();
    test.fail(
      true,
      "gap: the drawer lists the actions the server advertises, but nothing compares that set with the registry's declared callable tools, so a missing usable tool could not be detected - R4 shows the text tool list is capped at 200 names with no assertion that info tools survive, and R1 shows seven alias names are exported but filtered out of the provider view",
    );
    await expect(index.getByText(/every declared tool is listed/i)).toBeVisible();
  });

  test('The dock updates when the phase turns, with no stale lock.', async ({
    page,
  }) => {
    await startFarm(page);
    const sessionId = new URL(page.url()).searchParams.get('session');
    expect(sessionId, 'the farm url carries its session').not.toBeNull();
    const before = await turnContext(page.request, sessionId as string);
    await advancePhase(page);
    await expect
      .poll(
        async () =>
          (await turnContext(page.request, sessionId as string)).session.phase,
        { timeout: 15_000 },
      )
      .not.toBe(before.session.phase);
    await expect(page.locator('button[data-game-action]').first()).toBeVisible();
  });

  test('No tool id, registry key or raw JSON appears in the dock or drawer; tools read as plain verbs with a domain group.', async ({
    page,
  }) => {
    await startFarm(page);
    const dockText = await page.getByRole('main').innerText();
    expect(dockText, 'the dock shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index.getByRole('combobox', { name: 'Tool domain' })).toBeVisible();
    await expect(index.locator('ul button').first()).toBeVisible();
    test.fail(
      true,
      'gap: every drawer row prints the raw tool name in monospace beside the player label, so the registry key is on the player surface - R3 shows tool-name aliasing is split across findTool, enabling-tool hints and perturbation inversion with no single authority',
    );
    await expect(index.locator('li .font-mono')).toHaveCount(0);
  });

  test('Pinned tools persist across phases and appear in the dock with their current lock state.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('tablist', { name: 'Chore categories' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no pin/star control on a tool row and no pinned section in the dock',
    );
    await expect(page.getByRole('button', { name: /pin/i }).first()).toBeVisible();
  });

  test('Cost or time, when a tool has one, is unit-labelled on the row before use.', async ({
    page,
  }) => {
    await startFarm(page);
    const ready = page.locator('button[data-game-action]:not([disabled])');
    await expect(ready.first()).toBeVisible();
    for (const chip of await ready.all()) {
      await expect(
        chip,
        'every ready chore states its round cost on its face',
      ).toContainText(/1 round/);
    }
  });

  test('A listed-but-locked tool produces an error card with a report path and a working alternative, never a silent dead button.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText(/locked chore/).first().click();
    const locked = page.locator('button[data-game-action][disabled]');
    await expect(locked.first()).toBeVisible();
    test.fail(
      true,
      'gap: a locked chore is simply disabled with a title tooltip - there is no error card, no report path and no suggested working alternative; R1 shows an alias can even be advertised and then rejected at dispatch',
    );
    await expect(page.getByRole('button', { name: /report/i }).first()).toBeVisible();
  });

  test('At 360 px the dock and drawer have no horizontal overflow, targets are 44 px, and axe is clean with the drawer open.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    await expect(
      page.getByRole('dialog', { name: 'All farm tools' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the drawer rows and Close button are below the 44 px target the prompt promises for dock chips and drawer rows',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog', { name: 'All farm tools' })
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.getBoundingClientRect().height < 44)
          .map((button) => (button.textContent ?? '').trim().slice(0, 40)),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
  });
});
