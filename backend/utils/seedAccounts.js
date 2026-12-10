import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User, { USER_ROLES } from "../models/User.js";

/**
 * Controlled account provisioning utility for creating official and admin users.
 * Public registration (/api/auth/register) creates citizen accounts only.
 *
 * Usage:
 *   node utils/seedAccounts.js --role=admin --name="Admin Name" --email="admin@example.com" --password="StrongPassword123"
 *   node utils/seedAccounts.js --role=official --name="Officer Name" --email="official@example.com" --password="StrongPassword123"
 *
 * Or via environment variables:
 *   SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
 *   SEED_OFFICIAL_NAME, SEED_OFFICIAL_EMAIL, SEED_OFFICIAL_PASSWORD
 */

const parseCliArgs = (argv) => {
  const args = {};
  for (const arg of argv) {
    if (!arg.startsWith("--")) continue;
    const eqIndex = arg.indexOf("=");
    if (eqIndex === -1) continue;
    const key = arg.slice(2, eqIndex).trim();
    const value = arg.slice(eqIndex + 1).trim();
    args[key] = value;
  }
  return args;
};

const upsertControlledAccount = async ({ name, email, password, role }) => {
  if (!USER_ROLES.includes(role) || role === "citizen") {
    throw new Error(`Invalid controlled role "${role}". Allowed: official, admin.`);
  }
  if (!name || name.trim().length < 2) {
    throw new Error(`Name is required for ${role} account.`);
  }
  if (!email || !email.includes("@")) {
    throw new Error(`Valid email is required for ${role} account.`);
  }
  if (!password || password.length < 6) {
    throw new Error(`Password (min 6 chars) is required for ${role} account.`);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    existing.name = name.trim();
    existing.role = role;
    existing.password = password;
    await existing.save();
    console.log(`Updated ${role} account: ${existing.email}`);
    return;
  }

  const created = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role,
  });
  console.log(`Created ${role} account: ${created.email}`);
};

const run = async () => {
  const cli = parseCliArgs(process.argv.slice(2));
  const accountsToProvision = [];

  if (cli.role || cli.email || cli.password) {
    accountsToProvision.push({
      role: cli.role,
      name: cli.name || (cli.role === "admin" ? "LakeGuard Admin" : "LakeGuard Official"),
      email: cli.email,
      password: cli.password,
    });
  } else {
    if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
      accountsToProvision.push({
        role: "admin",
        name: process.env.SEED_ADMIN_NAME || "LakeGuard Admin",
        email: process.env.SEED_ADMIN_EMAIL,
        password: process.env.SEED_ADMIN_PASSWORD,
      });
    }
    if (process.env.SEED_OFFICIAL_EMAIL && process.env.SEED_OFFICIAL_PASSWORD) {
      accountsToProvision.push({
        role: "official",
        name: process.env.SEED_OFFICIAL_NAME || "LakeGuard Official",
        email: process.env.SEED_OFFICIAL_EMAIL,
        password: process.env.SEED_OFFICIAL_PASSWORD,
      });
    }
  }

  if (accountsToProvision.length === 0) {
    console.error(
      "No account parameters provided. Pass --role=admin|official --name=... --email=... --password=... or set SEED_ADMIN_* / SEED_OFFICIAL_* environment variables."
    );
    process.exit(1);
  }

  try {
    await connectDB();
    for (const account of accountsToProvision) {
      await upsertControlledAccount(account);
    }
  } catch (error) {
    console.error("Account provisioning failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
