import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Controlled-drainage-retention farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field card's Drainage block (outlet
 * mode, blocked days, retained share, coefficient, trafficability), the Outlet
 * control in the field plan, the work-window chip, and the inbox notice after
 * a blocked spell.
 *
 * Analysis (Partially supported): Partially supported. The engine already
 * prices a controlled outlet's bounded retention (35% rising to a 60% cap),
 * the 0.25 blocked-outlet derate and the trafficability gain, and publishes
 * retention, effective coefficient, outlet mode and trafficability per field;
 * the dashboard renders them as read-only table rows, but Guided Farm has no
 * outlet verb, no days-held counter (the seam stores only a boolean), and no
 * preview, receipt, inbox notice or season summary.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer):
 * verdict Partial; findings 4 medium, 3 low - DR-1 a blocked outlet is a flat
 * 0.25 derate with no age curve, DR-2 the coefficient path freezes retention
 * at 0.35 while the flux grows to 0.6, DR-3 the Night drainage advisory
 * ignores retention, DR-4 installed tile is not represented in NAV.
 */
const prompt = loadPrompt('environmental-prompts/67-controlled-drainage-retention-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field card shows outlet mode, blocked days, retained share, effective coefficient and trafficability together.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    const board = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    // The board prints the retained share with its basis and trafficability.
    await expect(
      board.getByText(/Drainage retained 0% - free outlet/),
    ).toBeVisible();
    await expect(
      board.getByText('trafficable', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the field environment board shows a retained drainage percentage with a basis sentence and a trafficability badge; there is no outlet mode control, blocked-days counter or effective coefficient; DR-2: the coefficient path uses a frozen 0.35 retention while the flux and readout grow to 0.6, and DR-6: outletSetDay is not stamped on block/unblock so held days cannot even be reconstructed',
    );
    await expect(board.getByText(/Blocked \d+ days?/i)).toBeVisible();
    await expect(board.getByText(/mm\/day/)).toBeVisible();
  });

  test("Blocking the outlet changes the next day's field water and trafficability, and the player can see the change.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    await expect(board.getByText(/Drainage retained/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet control to block or open, so the next day\'s field water and trafficability can never change from a player action; DR-1: even in the engine a blocked outlet is a constant 0.25 derate, so a 1-day and a 30-day block reopen identically',
    );
    await expect(board.getByText(/outlet mode/i)).toBeVisible();
  });

  test('The retained share is labelled a bounded model estimate with its cap shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    await expect(board.getByText(/Drainage retained 0%/)).toBeVisible();
    test.fail(
      true,
      'gap: the retained share prints as "Drainage retained X%" with a basis, but carries no model-estimate label and no cap - neither the 35% start, the 1%/day growth nor the 60% cap is written anywhere; DR-2: after 30 days the readout says 0.6 while the trafficability path still prices 0.35',
    );
    await expect(board.getByText(/capped at 60%/i)).toBeVisible();
    await expect(board.getByText(/model estimate/i)).toBeVisible();
  });

  test('Queued field work visibly waits on trafficability, with the reason and the next likely open day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    await expect(board.getByText(/Spray: open \(OK\)/)).toBeVisible();
    test.fail(
      true,
      'gap: work orders carry no waiting-on-trafficability state and the field board names no next likely open day estimate; stage 4: no days-to-trafficable projection is published, and the reopen check prices the frozen retention (DR-2)',
    );
    await expect(office.getByText(/likely open/i)).toBeVisible();
  });

  test('A failed asset derate is distinguished from a player-blocked outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no asset service derate row is shown, and a player-blocked outlet cannot be represented at all - the effective coefficient silently folds in both; DR-1: the block is a fixed derate with no published fraction, and DR-4: the drainage improvement carries no NAV bucket to show its condition',
    );
    await expect(office.getByText(/asset (service )?derate/i)).toBeVisible();
    await expect(office.getByText(/blocked by you/i)).toBeVisible();
  });

  test('Where the engine does not publish the derived retention fraction, the card shows the share as "not available" and explains the coefficient instead.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a missing retention fraction reads "Drainage retention not reported." with no explicit "not available" state and no coefficient explanation; DR-1: the blocked outlet\'s retained fraction is never published, only the controlled-mode one',
    );
    await expect(office.getByText(/effective coefficient/i)).toBeVisible();
  });

  test('The field is a picker showing acres and trafficability, and the outlet mode is a labelled radio group, not a raw id or free text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no field picker pairing acres with trafficability, and no outlet radio group (Open / Controlled / Blocked) anywhere; the outlet actions exist only in the raw manage_water_ops form',
    );
    await expect(
      office.getByRole('radiogroup', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('The retained-share target is bounded by the cap, unit-labelled and defaulted to the current share.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no retained-share target input exists, so it has no cap, no unit chip and no default from the current share; DR-1: the blocked branch has no age-based share to default to',
    );
    await expect(office.getByLabel(/retained share/i)).toBeVisible();
  });

  test('The confirmation shows both sides - share kept and field closed - before commitment, and the receipt repeats them as settled-model values afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet confirmation showing share kept against field closed, and no receipt repeating them as settled-model values; DR-3: the Night advisory computes drained mm as if the outlet were free, so the settled numbers would not match the flux',
    );
    await expect(office.getByText(/stays closed to machinery/i)).toBeVisible();
  });

  test('The retained share is labelled a model estimate with its cap wherever shown; the work-window day is labelled an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the retained share has no model-estimate label, no cap, and there is no work-window day to label an estimate; DR-2: the same setting is published as two different values (0.35 vs 0.6)',
    );
    await expect(office.getByText(/model estimate/i).first()).toBeVisible();
  });

  test('At 360 px the Drainage block has no horizontal overflow, targets are 44 px, and axe is clean with the outlet dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no outlet dialog exists to open, and the shared button size is h-8 (32 px), below the 44 px target',
    );
    const shortTargets = await office
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('dialog', { name: /outlet/i })).toBeVisible();
  });

  test("A test names the behaviour: blocking raises the share and closes the field, opening drains it, and a failed culvert is shown as a derate distinct from the player's block.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no outlet action can be taken in the UI, so blocking, opening and the culvert derate can never be shown as distinct outcomes; DR-1: blocking does not raise a share over time in the engine either, and DR-2: opening is priced with the frozen retention',
    );
    await expect(office.getByText(/blocking raises the share/i)).toBeVisible();
  });
});
