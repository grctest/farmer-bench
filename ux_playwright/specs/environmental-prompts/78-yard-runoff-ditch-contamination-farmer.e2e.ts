import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Yard-runoff ditch-contamination farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Yard card on the Livestock or Water desk
 * (containment, ditch distance, last rain, routed share), the Containment
 * action, the Complaint notice in the inbox, and the Community standing tile.
 *
 * Analysis (Needs core work): Needs core work - yard runoff exists only as a
 * pure engine seam with no persisted yard, containment state or player input:
 * the only live caller passes no containment, so the route can never fire, and
 * no surface can honestly show a routed share, a ditch proximity or a
 * "contain the yard" action until the engine consumes one; the neighbour
 * standing and complaint record it would feed already exist.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer):
 * verdict FAIL WITH FINDINGS on the agentic loop, PASS on the helper math;
 * findings 1 high, 2 medium, 2 low - YRD-01 containment is hardcoded at the
 * only Night caller so routing never fires, YRD-02 no yard containment state
 * or tool, YRD-03 contamination risk has no priced consequence or complaint.
 */
const prompt = loadPrompt('environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The Yard card shows containment state, ditch proximity and the last rain before a containment decision.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Yard card - containment state, ditch distance and the last rain event are nowhere on the desk; YRD-02: no yard entity or containment state is persisted, and YRD-01: the only live caller passes no containment, so the route can never fire',
    );
    await expect(office.getByText(/containment/i).first()).toBeVisible();
  });

  test('The routed share is labelled a model estimate with its inputs, and forecast rain is shown as a band, not a point.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no routed share is computed or shown, so it carries no model-estimate label and no inputs; the weather strip shows a seeded band but the yard has no rain reading; YRD-01: yardRunoffRouting always returns routedToDitch false and risk 0 at the only caller',
    );
    await expect(office.getByText(/routed share/i)).toBeVisible();
  });

  test('A complaint, when it fires, names the yard, the rain and the share at the time, and links to the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Relationship board')).toBeVisible();
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: the neighbours desk counts complaints but a complaint never names the yard, the rain and the routed share, and it links to no enabling action; YRD-03: the community complaint derives from eroding fields and manure-runoff violations only, never from yard contamination',
    );
    await expect(office.getByText(/neighbour complained/i)).toBeVisible();
  });

  test('The card distinguishes yard-runoff setbacks from manure-application setbacks.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the manure desk checks manure-application setbacks only; no yard-runoff setback is named or distinguished; YRD-02: no yard geometry (distance to ditch) is persisted, so there is nothing to check a yard-runoff setback against',
    );
    await expect(office.getByText(/yard[- ]runoff setback/i)).toBeVisible();
  });

  test("Where containment is fixed by the engine at the only live caller, the UI must not promise that the player's containment actions change the Night routing - it must say what the player can actually change.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Yard card at all, so the UI never states what a containment action can and cannot change about the Night routing; YRD-01: runNightAutomations is called with no containment input, so yardRunoffTowardDitch is always false and contained always true',
    );
    await expect(
      office.getByText(/containment is not yet a farm decision/i),
    ).toBeVisible();
  });

  test('Containment and stack moves end in a receipt with the state after, the cost posted, the hours used and the share the next rain routes; "Do another" keeps the yard selected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no containment or stack-move action exists, so there is no receipt with cost, hours used or the share the next rain routes; YRD-02: no tool sets or repairs containment',
    );
    await expect(office.getByText(/hours used/i)).toBeVisible();
  });

  test('The containment dialog shows cost, crew hours, the current share against the estimated share after as a range, and the standing at risk before the order can be placed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no containment dialog exists with cost, crew hours, share before versus after as a range, or the standing at risk; YRD-01: the share can never change from containment today, so any before/after range would be fiction',
    );
    await expect(office.getByText(/standing at risk/i)).toBeVisible();
  });

  test('Yard, stack and ditch are pickers with readable labels; no raw ditch id is typed and the setback distance sits beside each destination choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no yard, stack or ditch picker exists, and the ditch is never presented with its setback distance; YRD-02: the ditch is only an infrastructure asset record, with no draining-yards or setback readout',
    );
    await expect(office.getByRole('combobox', { name: /ditch/i })).toBeVisible();
  });

  test('An unavailable containment action stays visible with its reason (crew hours or cash), never a disabled button with an invisible cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no containment action to be unavailable, and no reason line naming the crew hours or cash gap; YRD-02: the containment order has no cost or crew-hours model to show a gap from',
    );
    await expect(
      office.getByText(/needs \d+ crew hours|\d+ crew hours available/i),
    ).toBeVisible();
  });

  test('The yard page at 360 px has no horizontal overflow, the containment dialog is axe serious/critical clean, and Escape closes it with focus returned to the Yard card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no containment dialog or Yard card to open or return focus to; YRD-01/YRD-02: neither the routing nor the containment lever is reachable from the UI',
    );
    await expect(page.getByRole('dialog', { name: /contain/i })).toBeVisible();
  });
});
