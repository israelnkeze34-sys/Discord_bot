const test = require("node:test");
const assert = require("node:assert/strict");
const { containsBlockedTerm, getModerationAction } = require("../src/moderation");
const { searchTeams } = require("../src/teams");

test("blocked terms match case-insensitively as whole words", () => {
  assert.equal(containsBlockedTerm("That is RUDE!", ["rude"]), true);
  assert.equal(containsBlockedTerm("prudent play", ["rude"]), false);
});

test("blocked phrases match across whitespace", () => {
  assert.equal(containsBlockedTerm("that phrase is not okay", ["phrase is"]), true);
});

test("team autocomplete filters names and caps results at Discord's limit", () => {
  assert.deepEqual(searchTeams("liverpool"), ["Liverpool"]);
  assert.deepEqual(searchTeams("not a club"), []);
  assert.equal(searchTeams("").length, 25);
});

test("moderation warns three times and marks the third warning as final", () => {
  assert.deepEqual(getModerationAction(0), {
    type: "warning",
    warningCount: 1,
    isLastWarning: false,
  });
  assert.deepEqual(getModerationAction(2), {
    type: "warning",
    warningCount: 3,
    isLastWarning: true,
  });
  assert.deepEqual(getModerationAction(3), { type: "timeout" });
});
