import dns from "dns";
import mongoose from "mongoose";

const FALLBACK_DNS_SERVERS = ["8.8.8.8", "1.1.1.1"];

/**
 * Node's c-ares resolver can default to loopback DNS (127.0.0.1) on Windows,
 * which causes `querySrv ECONNREFUSED` for `mongodb+srv://` URIs.
 */
const applyDnsFallbackIfNeeded = (force = false) => {
  const currentServers = dns.getServers();
  const onlyLoopback =
    currentServers.length === 0 ||
    currentServers.every((server) => server === "127.0.0.1" || server === "::1");

  if (force || onlyLoopback) {
    dns.setServers(FALLBACK_DNS_SERVERS);
  }
};

/**
 * Determine whether the MongoDB URI omits a database path (e.g. ends with `/`).
 * Returns a default dbName so collections do not fall back to `test`.
 */
const resolveDbNameOption = (uri) => {
  try {
    const normalized = uri.replace(/^mongodb(\+srv)?:\/\//, "https://");
    const parsed = new URL(normalized);
    const hasDbInPath = parsed.pathname && parsed.pathname !== "/";
    if (!hasDbInPath) {
      return process.env.MONGO_DB_NAME || "lakeguard_bengaluru";
    }
  } catch {
    // Let Mongoose validate malformed URIs directly
  }
  return undefined;
};

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    throw new Error("MONGO_URI is missing from environment variables");
  }

  const dbName = resolveDbNameOption(mongoUri);
  const connectOptions = {
    serverSelectionTimeoutMS: 10000,
    ...(dbName ? { dbName } : {}),
  };

  if (mongoUri.startsWith("mongodb+srv://")) {
    applyDnsFallbackIfNeeded(false);
  }

  try {
    const connection = await mongoose.connect(mongoUri, connectOptions);
    console.log(
      `MongoDB connected successfully: ${connection.connection.host} (database: ${connection.connection.name})`
    );
    return connection;
  } catch (error) {
    const isSrvDnsError =
      mongoUri.startsWith("mongodb+srv://") &&
      /querySrv|EREFUSED|ECONNREFUSED|ESERVFAIL/i.test(error.message);

    if (isSrvDnsError) {
      applyDnsFallbackIfNeeded(true);
      try {
        const connection = await mongoose.connect(mongoUri, connectOptions);
        console.log(
          `MongoDB connected successfully: ${connection.connection.host} (database: ${connection.connection.name})`
        );
        return connection;
      } catch (retryError) {
        console.error("MongoDB connection failed:", retryError.message);
        throw retryError;
      }
    }

    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
};

export default connectDB;
