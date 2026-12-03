const fs = require("fs");
const path = require("path");
const { createSeedData } = require("./seed");

const DATA_FILE = path.join(__dirname, "data.json");
const TEMP_FILE = path.join(__dirname, "data.json.tmp");

let writeChain = Promise.resolve();

function ensureDatabase() {
  if (!fs.existsSync(DATA_FILE)) {
    const seed = createSeedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw);
}

function readData() {
  return ensureDatabase();
}

// Serialize writes so concurrent API calls never interleave file updates.
function mutate(mutator) {
  const run = writeChain.then(async () => {
    const db = ensureDatabase();
    const result = await mutator(db);
    fs.writeFileSync(TEMP_FILE, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(TEMP_FILE, DATA_FILE);
    return result;
  });
  writeChain = run.catch(() => {});
  return run;
}

function nextId(items, prefix, startNumber) {
  let max = startNumber - 1;
  for (const item of items) {
    const match = String(item.id || "").match(/(\d+)$/);
    if (match) {
      const val = parseInt(match[1], 10);
      if (val > max) max = val;
    }
  }
  return `${prefix}${max + 1}`;
}

function nextConsumerNo(customers) {
  let max = 100100;
  for (const cust of customers) {
    const match = String(cust.consumerNo || "").match(/(\d+)$/);
    if (match) {
      const val = parseInt(match[1], 10);
      if (val > max) max = val;
    }
  }
  return `CN-${max + 1}`;
}

function sanitizeCustomer(customer) {
  const copy = { ...customer };
  delete copy.passwordHash;
  return copy;
}

module.exports = {
  readData,
  mutate,
  nextId,
  nextConsumerNo,
  sanitizeCustomer
};
