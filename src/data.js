export const SIG = '#7ef7d4';
export const MIN = {
  ferrita: { n: 'Ferrita', c: '#c98a6a', p: 14 }, cristall: { n: 'Cristall', c: '#9fc4ff', p: 26 },
  lumen: { n: 'Lumen', c: '#ff8fc0', p: 48 }, piroxe: { n: 'Piroxè', c: '#ff7a3a', p: 62 }, criogel: { n: 'Criogel', c: '#7fe3ff', p: 56 }, eter: { n: 'Èter', c: '#e8d27a', p: 120 },
};
export const UP = {
  motor: { n: 'Motor', d: 'Més velocitat i salts que gasten menys.', m: 'piroxe' }, armes: { n: 'Canons', d: 'Més dany, més cadència i més míssils.', m: 'piroxe' },
  escut: { n: 'Escut', d: 'Aguanta més i es recarrega abans.', m: 'criogel' }, carga: { n: 'Bodega', d: 'Més espai per a minerals.', m: 'lumen' },
  vestit: { n: 'Vestit i motxilla', d: 'Més protecció, oxigen i estona de vol.', m: 'lumen' },
};
export const UPC = [[350, 0], [900, 6], [2200, 14]];
export const PLA = {
  verdaia: { n: 'Verdaia', d: 'Selva de fulles roses. Tranquil·la.', pos: [5200, 60, 1500], r: 420, grav: 15, min: 'lumen', haz: null,
    sp: { type: 0, a: '#1d5f63', b: '#2f8f7c', c: '#d4517a', d: '#e9b98f', atm: '#8fd0ff', cloud: .55, freq: 2.2 },
    sky: { top: '#2f62b0', hor: '#ffc9a8', low: '#ff8f6e', sun: '#fff0d8', moon: '#d9b7e8' }, fog: 1900, water: { y: 0, k: 0, a: '#0f5f74', b: '#4fc4bf' },
    ground: ['#e4bd94', '#3f8a72', '#2f6e66', '#7b5f7c'], far: '#8f5a78', grass: ['#3fa486', '#f08aa6'] },
  cendra: { n: 'Cendra', d: 'Volcans i rius de lava. La calor gasta el vestit.', pos: [-2600, -150, 4300], r: 340, grav: 18, min: 'piroxe', haz: 'calor',
    sp: { type: 1, a: '#1a1216', b: '#3a2a2c', c: '#6b4a42', d: '#ff6a1f', atm: '#ff8a5a', cloud: .3, freq: 2.6 },
    sky: { top: '#34182a', hor: '#e0653a', low: '#ff8a3a', sun: '#ffd0a0', moon: '#7a4a4a' }, fog: 1300, water: { y: 0, k: 1, a: '#ff4a10', b: '#ffd060' },
    ground: ['#80503f', '#5c434a', '#46363f', '#6e545a'], far: '#352a2f', grass: null },
  nivia: { n: 'Nívia', d: 'Gel, tempestes i un fred que cala.', pos: [-6800, 300, -3800], r: 460, grav: 12, min: 'criogel', haz: 'fred', ring: 1,
    sp: { type: 2, a: '#5fa3cc', b: '#dcecf6', c: '#ffffff', d: '#8396b8', atm: '#c8e6ff', cloud: .45, freq: 1.9 },
    sky: { top: '#3f78c4', hor: '#e6eef6', low: '#ffb9b0', sun: '#ffffff', moon: '#eaf2ff' }, fog: 1100, water: { y: 0, k: 2, a: '#6fb7dc', b: '#d8f2ff' },
    ground: ['#cfe6f4', '#f2f7fb', '#dfeaf4', '#62728f'], far: '#dfe9f3', grass: null },
  orfe: { n: 'Orfe', d: 'No surt a cap carta. D’aquí ve el senyal.', pos: [3800, 900, -9200], r: 380, grav: 8.5, min: 'eter', haz: 'tòxic', hidden: 1,
    sp: { type: 3, a: '#241c46', b: '#4a3f86', c: '#8fe6cf', d: '#e8d27a', atm: '#9ff0d8', cloud: .7, freq: 1.6 },
    sky: { top: '#231a56', hor: '#a8ead6', low: '#f0b8d0', sun: '#fff4d0', moon: '#f0d890' }, fog: 1600, water: { y: 4, k: 3, a: '#3a2f6e', b: '#8f7fd0' },
    ground: ['#3a3358', '#463d68', '#3a3358', '#5a5080'], far: '#3a3358', grass: ['#d9b65c', '#fff0b0'] },
};
export const SPE = { // k: arquetip
  verdaia: [['pi', 'Pi llanterna', 'Encén els fruits quan algú canta a prop.'], ['para', 'Bolet para-sol', 'La seva ombra pot refugiar un ramat sencer.'], ['fal', 'Falguera de vidre', 'Dringa amb el vent. Talla si la toques.'],
    ['camell', 'Remugant de coll llarg', 'Pasturen junts i mai deixen ningú enrere.', 'walker', { s: 1.5, c: '#e8c7a0', c2: '#b0527a', neck: 1.7, legs: 4 }], ['medusa', 'Medusa d’aire', 'Sura plena de gas tebi. No pica; saluda.', 'floater', { s: 1, c: '#ff9fc6', c2: '#ffe0b8' }], ['saltic', 'Saltiró', 'Et segueix fins que el mires.', 'hopper', { s: .55, c: '#7fd6c0', c2: '#fff2d8' }]],
  cendra: [['coral', 'Coral de cendra', 'Creix un pam cada erupció.'], ['espina', 'Espina d’obsidiana', 'No és una planta. No del tot.'], ['brasa', 'Flor de brasa', 'S’obre a 400 graus i fa olor de pluja.'],
    ['cuirassat', 'Cuirassat de lava', 'Es banya a la lava per treure’s els paràsits.', 'walker', { s: 1.8, c: '#4a3a40', c2: '#ff7a2a', neck: .5, legs: 6, g: 1.2 }], ['guspira', 'Guspira', 'Un cos fet gairebé tot de llum.', 'floater', { s: .5, c: '#ffb040', c2: '#ff5a20', g: 1.6 }], ['ratcendra', 'Ratacendra', 'Emmagatzema pedres calentes per a l’hivern.', 'hopper', { s: .5, c: '#8a6a64', c2: '#ffb27a' }]],
  nivia: [['gebre', 'Pi de gebre', 'Les agulles són gel; la saba, no.'], ['agulla', 'Agulla blava', 'Vibra abans de cada tempesta.'], ['molsa', 'Molsa lluent', 'Escalfa la neu del voltant mig grau.'],
    ['llanut', 'Gegant llanut', 'Camina sempre contra el vent.', 'walker', { s: 2.3, c: '#f0ece4', c2: '#7f8fb0', neck: .7, legs: 4 }], ['manta', 'Manta de neu', 'Plana hores sense moure ni una ala.', 'flyer', { s: 1.5, c: '#a8d4f0', c2: '#ffffff' }], ['bola', 'Boleta', 'Rodola quan té pressa.', 'hopper', { s: .6, c: '#ffffff', c2: '#7fc4f0' }]],
  orfe: [['penjant', 'Arbre penjant', 'Arrela al cel i floreix cap avall.'], ['campana', 'Campana d’Halia', 'Repeteix les quatre primeres notes del senyal.'], ['herba', 'Herba de llum', 'Algú la va plantar en línia recta.'],
    ['vela', 'Vela daurada', 'Fa la volta a Orfe cada tres dies.', 'flyer', { s: 2, c: '#f0d080', c2: '#fff6d8', g: .3 }], ['fanal', 'Fanaler', 'Il·lumina el camí als que arriben.', 'floater', { s: 1.2, c: '#8ff0d4', c2: '#e8fff6', g: .9 }], ['guarda', 'Guardià cec', 'Fa quatre mil anys que espera visita.', 'walker', { s: 1.6, c: '#5a4f90', c2: '#e8d27a', neck: 1.1, legs: 4, g: .3 }]],
};
export const FRAG = {
  verdaia: { t: '«Encara hi som.»', s: 'És una veu. I respira.' },
  cendra: { t: '«Ens vam amagar d’allò que apaga les estrelles.»', s: 'Halia no va desaparèixer. Va fugir.' },
  nivia: { t: '«Qui ho escolti, que triï: respondre’ns o deixar-nos dormir.»', s: 'No és una trucada d’auxili. És una pregunta.' },
};
export const LORE = [
  'Diari de la Mestral: «El senyal canvia quan t’hi acostes. Com si et mirés.»', 'Inscripció: «Vam plegar la casa i vam apagar els llums.»',
  'Diari de la Mestral: «Sóc l’última. Si trobes la nau, la cafetera encara funciona.»', 'Inscripció: «No és mort, el que calla.»',
  'Registre pirata: «Els Buits paguem per cada antena trencada. Ordres de dalt.»', 'Inscripció: «Tres llocs guarden la veu. El quart la va dir.»',
  'Diari de la Mestral: «L’Ixara em va dir que no hi anés. Plorava.»', 'Inscripció: «Vam sembrar flors en línia perquè trobéssiu el camí.»',
];
