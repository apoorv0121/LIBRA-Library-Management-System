const test = require("node:test");
const assert = require("node:assert/strict");

test("project metadata exposes required scripts", () => {
  const pkg = require("../package.json");
  assert.equal(pkg.scripts.start, "node server.js");
  assert.equal(pkg.scripts.test, "node --test");
  for (const dep of ["express", "mongoose", "jsonwebtoken", "bcryptjs"]) {
    assert.ok(pkg.dependencies[dep], `${dep} dependency should be declared`);
  }
});
test("role model is restricted to student and admin", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../src/models/User"), "utf8");
  assert.match(source, /enum:\s*\["student",\s*"admin"\]/);
});
