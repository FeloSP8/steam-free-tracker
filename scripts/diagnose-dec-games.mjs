// Script de diagnostico TEMPORAL: investiga por que 4 juegos mencionados en
// articulos de Infobae (Chess Pit, Deepest Maze, Billard Masters Legacy,
// Fishpals; y antes Abandoned Below, Cluckin' Crash, LYSSA: Goddess of Rage)
// no fueron detectados. Solo lectura, no envia email ni toca estado.
import {
  resolveAppIdByTitle,
  fetchAppDetails,
  fetchStoreItem,
  fetchStoreQueryFreeGames,
} from "../src/steamApi.js";
import { fetchSteamGiveaways } from "../src/gamerPower.js";
import { fetchFeedGiveaways } from "../src/feeds.js";

const TITLES = [
  "Chess Pit",
  "Deepest Maze",
  "Billard Masters Legacy",
  "Fishpals",
  "Abandoned Below",
  "Cluckin' Crash",
  "LYSSA: Goddess of Rage",
];

async function main() {
  console.log("Descargando fuentes de giveaways (GamerPower, feeds, consulta de tienda)...");
  const [giveaways, feedGiveaways, queryResults] = await Promise.all([
    fetchSteamGiveaways(),
    fetchFeedGiveaways({ maxAgeDays: 14 }),
    fetchStoreQueryFreeGames("us", "spanish", { maxSearchPages: 5, resultsPerPage: 100 }),
  ]);
  console.log(
    `GamerPower: ${giveaways.length} | feeds: ${feedGiveaways.length} | ` +
      `consulta de tienda (gratis/100%): ${queryResults.length}\n`
  );

  for (const title of TITLES) {
    console.log(`=== ${title} ===`);

    const appid = await resolveAppIdByTitle(title, "us", "spanish");
    if (!appid) {
      console.log("  storesearch: no se encontro ningun appid para este titulo.\n");
      continue;
    }
    console.log(`  appid resuelto: ${appid}`);

    const inGamerPower = giveaways.some((g) => g.appid === appid);
    const inFeeds = feedGiveaways.some((g) => g.appid === appid);
    const inQuery = queryResults.some((g) => g.appid === appid);
    console.log(`  En GamerPower: ${inGamerPower} | en feeds: ${inFeeds} | en consulta de tienda: ${inQuery}`);

    const [details, storeItem] = await Promise.all([
      fetchAppDetails(appid, "us", "spanish"),
      fetchStoreItem(appid, "us", "spanish"),
    ]);

    if (!details) {
      console.log("  appdetails: sin datos (quiza restringido por region).\n");
      continue;
    }

    console.log(`  nombre="${details.name}" tipo=${details.type} is_free=${details.isFree}`);
    console.log(`  priceOverview: ${JSON.stringify(details.priceOverview)}`);
    console.log(`  freeToKeep (appdetails/package_groups): ${JSON.stringify(details.freeToKeep)}`);
    console.log(`  freeToKeep (GetItems): ${JSON.stringify(storeItem?.freeToKeep)}`);
    console.log(`  freeUntil (GetItems): ${storeItem?.freeUntil ?? null}`);
    console.log("");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
