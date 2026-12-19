# Yangi yil — Three.js

Kechasi qor yog'ayotgan qishloq manzarasi ko'rinishidagi interaktiv 3D Yangi yil
tabrigi va kichkina o'yin maydoni. Hamma narsa prosedural yaratilgan: 3D modellar,
teksturalar va musiqa faylsiz, kod orqali yasalgan.

## Ishga tushirish

```bash
npm install
npm run dev     # dev-server
npm run build   # tsc + vite build -> dist/
npm run preview # buildni lokal ko'rish
npm run lint    # oxlint
npm test        # pure-logika testlari (seed, to'qnashuv, audio step-xarita)
```

## O'yin

- **Maqsad:** janubi-sharq chetroqda kiyiklari bilan to'xtab turgan chanadan
  sovg'ani olib, boshqarib turgan Qorbobo bilan uyning eshigi oldidagi oltin
  dumaloq belgiga **E** tugmasi bilan qo'yish. Sovg'a qo'yilgach Qorbobo eshik
  oldidagi pechenyeni olib yeydi (HUDda pechenye rasmlari bilan hisoblagich).
  Hammasi yetkazilsa — "Bayram muborak!" va fajerwerk.
- **Bonus kvest:** 3 ta qor sharini ko'k halqaga itarib keltirib, qor odamni yig'ing.
  Qor shari yonida **E** ni bosib turib (yoki unga turtib) itarib yuriladi; qo'yib
  yuborsangiz shar to'xtaydi.
- **Kengaytirilgan sahna (real ko'chalar setkasi):** Main va North ko'chalarini
  kesib o'tuvchi ko'chalar, trotuarlar, piyodalar o'tish joylari, svetaforlar,
  "to'xtash" belgilari, lyuklar, ko'cha chetida turgan mashinalar, 30 ta uy;
  shuningdek yarmarka chodirlari, karusel, girlanda arkalari, qor odamlar
  oilasi, it chang'isi, skameykadagi mushuk, pochta qutisi va panjaralar.
- **Yangi tumanlar:** g'arbda **"Muzloq ko'l"** — muzlagan ko'l (ustida xuddi
  katokdagidek sirpanib yuriladi), yog'och iskala, baliq teshiklari, qarmoq,
  skameykalar va chiroqlar; sharqda **"Qishki o'rmon"** — qalin qarag'ay
  xiyoboni, qor odamlar, skameyka va yo'l ko'rsatkichi. Maydon x bo'ylab
  ikki barobar kengaytirilgan, yangi uylar va ko'cha chiroqlari qo'shilgan.
- **Yashil elflar:** Qorbobo shapkasidagi 4 ta elf butun shahar bo'ylab yugurib
  quvlashmachoq o'ynaydi (tegish almashadi) va bir-biriga qor otadi. Sizga ham
  otishadi; oldingizga kelsa yoki yaqinlashsangiz qor otib qochadi — tekkanida
  kichkina sakrashingiz va HUDda xabar chiqadi.
- **Katta real katok:** bortlar (janubda kirish joyi bilan), qizil yuqori rels,
  sariq tepish chizig'i, markaziy doira va ko'k chiziqlar, ikkita darvoza,
  yorug'lik minoralari va qor-parcha belgili kirish darvozasi.
- **Test elementlari (butun sahna bo'ylab):** shimoli-g'arbda ko'rish g'ildiragi,
  janubi-g'arbda chang'i tepaligi (lift + chang'ichilar), ko'chalar bo'ylab
  aylanuvchi poyezd, katok yonida muz haykallar shaharchasi, chana yonida bug'u
  qo'rag'i, asosiy ko'cha boshida "YANGI YIL" kirish arkasi va yo'nalish belgili ustun.
- **Qor otish (F):** eng yaqin elfaqqa (bo'lmasa oldinga) qor otasiz — tekkan
  elflar sakraydi, HUDda "Elflar" hisoblagichi bor. Ular ham sizga otadi.
  Mobil qurilmada alohida "Otish" tugmasi bor.
- **O'zaro ta'sir (E):** yaqinlashganda HUDda amal nomi chiqadi va **E** bilan:
  markaz maydondagi katta qo'ng'iroqni chalasiz (chalingan ovoz + tebranish),
  ko'ldagi baliq teshigida baliq tutasiz (sakrab chiqqan baliq + "Baliq"
  hisoblagichi), skameykadagi mushukni silaysiz, karuselni tez aylantirasiz.
  Mobil qurilmada bu amal "Amal" tugmasi orqali bajariladi.
- Sovg'ani chanadan olish uchun chana yoniga boring (avtomatik olinadi). Eshik
  oldidagi oltin halqaga yaqinlashsangiz **E** belgisi chiqadi — bosing va sovg'a
  qo'yiladi, keyin pechenye yeyiladi. **E** boshqa joyda sovg'ani tashlab yuboradi.
- Personajni sichqoncha bilan bosing yoki **WASD / strelkalar** — yurish,
  **Shift** — yugurish, **Space** — sakrash.
- **T** yoki "Ko'rinish" tugmasi — 3-shaxs / 1-shaxs kamera. 1-shaxsda
  sichqoncha (bosilganda pointer-lock) bilan atrofga qarash mumkin.
- Archa yonida **Qorqiz** turadi: qo'llaydi, boshini sizga buradi va sovg'a
  yetkazsangiz sakrab xursand bo'ladi.
- Osmonda **aurora** va vaqti-vaqti bilan **oqar yulduzlar**; qorda oyoq izlari
  va sovuq nafas bug'i qoladi.
- HUDda Yangi yilga qolgan vaqt taymeri — 00:00 da avtomatik fajerwerk.
- Mobil qurilmalarda virtual joystik va Sakrash/Sovg'a tugmalari chiqadi.
- Yuqori-o'ngda: kamera rejimi, musiqa va Kunduz/Kecha. Sifat tugmasi yo'q — pixel-ratio faqat FPS tushsa avtomatik pasayadi.
- Sahna deterministik: `?seed=123` bilan bir xil manzarani qayta ochish mumkin.

Loyiha tuzilishi va tarixi: [docs/index.md](docs/index.md).
