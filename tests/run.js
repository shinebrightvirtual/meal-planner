// Runs every browser test in tests/flows against a fresh dev server
// (fake Notion + fake Claude), one at a time. Exit code 1 if anything fails.
//   npm test            run them all
//   npm test -- skip    run only flows whose name contains "skip"
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const LOCAL = 8935, REMOTE = 8936;
const only = process.argv[2];
const flows = fs.readdirSync(path.join(__dirname, "flows")).filter((f) => f.endsWith(".js") && (!only || f.includes(only))).sort();
const shots = fs.mkdtempSync(path.join(os.tmpdir(), "mk-shots-"));

function server(port, env) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(__dirname, "devserver.js"), String(port)], { env: Object.assign({}, process.env, env), stdio: ["ignore", "pipe", "pipe"] });
    p.stdout.on("data", (d) => { if (String(d).includes("listening")) resolve(p); });
  });
}
function run(file) {
  return new Promise((resolve) => {
    let out = "";
    const p = spawn(process.execPath, [path.join(__dirname, "flows", file)], { cwd: shots, env: process.env });
    const timer = setTimeout(() => { out += "\nTIMED OUT"; p.kill(); }, 180000);
    p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => { clearTimeout(timer); resolve({ code, out }); });
  });
}

(async () => {
  let failed = 0;
  for (const f of flows) {
    // A flow can ask for a bigger fake recipe list with a "// needs: MORE_IDEAS" line.
    const extra = /needs: MORE_IDEAS/.test(fs.readFileSync(path.join(__dirname, "flows", f), "utf8")) ? { MORE_IDEAS: "1" } : {};
    const a = await server(LOCAL, extra);
    const b = await server(REMOTE, Object.assign({ NOTION_TOKEN: "fake", ANTHROPIC_API_KEY: "fake", APP_PASSCODE: "1234" }, extra));
    const { code, out } = await run(f);
    a.kill(); b.kill();
    const oks = (out.match(/^ok /gm) || []).length;
    const bad = code !== 0 || /FAIL|TIMED OUT|Error/.test(out);
    if (bad) failed++;
    console.log((bad ? "✗ " : "✓ ") + f.replace(".js", "") + "  (" + oks + " checks)");
    if (bad) console.log(out.split("\n").filter((l) => /FAIL|Error|TIMED|waiting for/.test(l)).slice(0, 6).map((l) => "    " + l.trim()).join("\n"));
    await new Promise((r) => setTimeout(r, 300));
  }
  console.log("\n" + (flows.length - failed) + " of " + flows.length + " passed. Screenshots: " + shots);
  process.exit(failed ? 1 : 0);
})();
