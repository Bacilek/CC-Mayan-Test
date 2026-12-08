// Všechny ladicí parametry na jednom místě. Po uložení se hra sama obnoví.
export const CHOP = {
  swingTime: 0.24,        // s, délka samotného seku (menší = rychlejší)
  snap: 2.4,              // ostrost začátku švihu (1 = rovnoměrný pohyb)
  windupTime: 0.09,       // s, nápřah
  recoverTime: 0.22,      // s, návrat
  reach: 1.9,             // m, dosah zásahu od očí
  leafResistance: 0.004,  // o kolik jeden list zpomalí sek (0 = žádný odpor)
  stemResistance: 0.05 ,   // totéž pro stonek / liánu
  minSpeed: 0.72,         // nejnižší násobek rychlosti seku při odporu
  debrisPerLeaf: 4,       // úlomky z jednoho listu
  debrisPerStem: 10,      // úlomky ze stonku
  hitPadding: 0.11,        // m, tolerance zásahu kolem čepele
};

export const PLAYER = {
  height: 1.65,
  speed: 2.6,
  runSpeed: 4.2,
  radius: 0.28,           // m, poloměr, ve kterém listí překáží
  blockDensity: 8,        // kolik "váhy" listí/stonků v poloměru zastaví hráče
  mouseSens: 0.0022,
};

export const GFX = {
  renderScale: 0.8,       // interní rozlišení vůči oknu
  minRenderScale: 0.6,
  autoScale: true,        // sníží/zvýší rozlišení podle FPS
  shadowSize: 2048,
  msaa: 2,
  bloom: { strength: 0.35, radius: 0.5, threshold: 1.1 },
};

export const WORLD = { minX: -13, maxX: 13, minZ: -38, maxZ: 4.8 };
