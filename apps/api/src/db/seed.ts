import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { SEED_DEMO_USER_ID } from "@repo/shared";
import pg from "pg";
import * as schema from "./schema";
import { users } from "./schema";

const DEMO_EMAIL = "demo.seed@booking-system.local";

async function seed() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL tanımlı değil. apps/api/.env dosyasını kontrol edin.");
    process.exit(1);
  }

  const pool = new pg.Pool({ connectionString });
  const db = drizzle(pool, { schema });

  try {
    await db
      .insert(users)
      .values({
        id: SEED_DEMO_USER_ID,
        email: DEMO_EMAIL,
      })
      .onConflictDoNothing({ target: users.id });

    console.log(
      `Seed tamamlandı. Demo kullanıcı id: ${SEED_DEMO_USER_ID} (${DEMO_EMAIL})`,
    );
  } finally {
    await pool.end();
  }
}

void seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
