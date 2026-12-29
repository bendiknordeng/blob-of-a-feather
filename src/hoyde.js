// Høydekartet. Områdene ble tegnet for et tårn på 254 meter, og så ble det bygd en gåte til inn i hvert av dem.
// Hvert innskudd er [hvor i den gamle tegningen, hvor mange meter som er lagt til der]. Y gjør om en gammel høyde til den virkelige.
export const INN = { verk: [41.2, 20], klokke: [43.0, 16], tak: [86.0, 20], ledning: [88.2, 18], himmel: [118.9, 22], torden: [146.5, 20], trekk: [167.0, 17], boble: [189.4, 21], nordlys: [210.0, 16], stjerner: [212.0, 17], bane: [233.9, 20] };
const L = Object.values(INN);
export const Y = (y) => { let s = y; for (const [c, h] of L) if (y >= c) s += h; return s; };
