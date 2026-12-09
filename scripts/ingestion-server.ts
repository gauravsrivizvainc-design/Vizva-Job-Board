import { runIngestionCycle } from "../src/lib/ingestion/worker";

const INTERVAL_MS = parseInt(process.env.INGESTION_INTERVAL_MS || "300000", 10);

async function start() {
  console.log(`[IngestionServer] Starting continuous UK job ingestion (interval: ${INTERVAL_MS}ms)`);
  const tick = async () => {
    try {
      const summary = await runIngestionCycle();
      console.log(`[IngestionServer] Cycle complete:`, JSON.stringify(summary));
    } catch (err) {
      console.error(`[IngestionServer] Cycle error:`, err);
    }
  };

  await tick();
  setInterval(tick, INTERVAL_MS);
}

start();
