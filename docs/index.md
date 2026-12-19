# Loyiha tuzilishi

## Papkalar

- `src/components/ThreeScene.tsx` — asosiy 3D sahna, o'yin sikli va HUD.
- `src/three/world.ts` — dunyoni yig'ish (`buildWorld`); joylashuv ma'lumotlari `worldData.ts` da.
- `src/three/builders/` — alohida modullar: `house`, `tree`, `lamp`, `car`, `character`,
  `snowmaiden`, `sleigh`, `reindeer`, `gift`, `sky`, `street`, `snowman`, `carousel`,
  `ferris`, `ski`, `train`, `ice`, `lake` (muzlagan ko'l tumani), `bell`, `dog`, `elf`, `reindeerPen`.
- `src/three/interactions.ts` — E tugmali o'zaro ta'sir nuqtalari (qo'ng'iroq,
  baliq teshiklari, mushuk, karusel) va `nearestInteraction` sof funksiyasi.
- Yangi tumanlar: g'arbda "Muzloq ko'l" (`LAKE_POS`, `createFrozenLake`), sharqda
  "Qishki o'rmon"; o'yin chegarasi `PLAY_BOUNDS` (`x ±92`), sirpanish zonalari
  `iceZones` (katok + ko'l) `world.ts` dan qaytariladi.
- `src/three/shared.ts` — material/geometriya keshi, `std()`, `box()`/`sphere()`,
  statik mesh birlashtirish (`mergeStaticGroup`/`mergeStaticScene`) va `disposeObject()`.
- `src/three/materials.ts` — umumiy materiallar (`SNOW_MAT`, `GOLD`, `WOOD` va h.k.) va garland yorug'ligi.
- `src/three/textures.ts` — protsedural canvas teksturalar (keshlanadi).
- `src/three/effects.ts`, `player.ts`, `audio.ts`, `rng.ts` — effektlar, fizika, audio va deterministik RNG.
- `scripts/check-logic.ts` — `npm test` orqali ishlaydigan sof mantiq testlari.

## Optimizatsiya qoidalari

- Bir xil geometriya/material uchun `shared.ts` keshlaridan foydalaning; vertexlari
  o'zgartiriladigan geometriyani esa keshdan olmang (masalan, Snow Maiden etagi).
- Ko'p nusxali statik obyektlarni `InstancedMesh` yoki `mergeStaticGroup` bilan birlashtiring.
- `docs/index.md` README dan havola qilinadi; sahna o'zgarsa shu ro'yxatni yangilang.
